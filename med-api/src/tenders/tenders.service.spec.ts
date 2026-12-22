import { CacheModule } from '@nestjs/cache-manager';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { GOOGLE_TOKEN_VERIFIER } from '../auth/google-token-verifier.port';
import { TokenSessionService } from '../auth/token-session.service';
import { appConfig } from '../config';
import { SettingsModule } from '../settings/settings.module';
import { NestSheetCacheAdapter } from '../sheets/nest-sheet-cache.adapter';
import { SHEET_CACHE_PORT } from '../sheets/sheet-cache.port';
import {
  SHEET_FEED_PORT,
  type SheetFeedPort,
} from '../sheets/sheet-feed.port';
import { TendersService } from './tenders.service';

describe('TendersService', () => {
  const user = {
    sub: 'sub-alice',
    email: 'alice@hospital.vn',
    accessToken: 'token-alice',
  };

  async function buildService(
    sheetFeed: SheetFeedPort,
    tendersId = 't-id',
    chemicalTendersId = 'hc-id',
  ) {
    process.env.SPREADSHEET_TENDERS_ID = tendersId;
    process.env.SPREADSHEET_CHEMICAL_TENDERS_ID = chemicalTendersId;

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
        SettingsModule,
      ],
      providers: [
        TendersService,
        TokenSessionService,
        { provide: SHEET_CACHE_PORT, useClass: NestSheetCacheAdapter },
        { provide: SHEET_FEED_PORT, useValue: sheetFeed },
        {
          provide: GOOGLE_TOKEN_VERIFIER,
          useValue: { verify: vi.fn() },
        },
      ],
    }).compile();

    return {
      moduleRef,
      service: moduleRef.get(TendersService),
      tokenSessions: moduleRef.get(TokenSessionService),
    };
  }

  it('returns NOT_CONFIGURED cleanly without calling Sheets when SPREADSHEET_TENDERS_ID is empty', async () => {
    const fetchSheetRanges = vi.fn();
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed, '');

    const res = await service.getTenders(user);
    expect(res).toMatchObject({
      status: 'NOT_CONFIGURED',
      spreadsheetId: '',
      screen: 'tenders',
    });
    expect(fetchSheetRanges).not.toHaveBeenCalled();

    await moduleRef.close();
  });

  it('invalidates token session and throws UnauthorizedException when Sheets returns UNAUTHENTICATED', async () => {
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges: vi.fn().mockResolvedValue({ status: 'UNAUTHENTICATED' }),
      checkAccess: vi.fn(),
    };
    const { moduleRef, service, tokenSessions } = await buildService(sheetFeed);
    const invalidateSpy = vi.spyOn(tokenSessions, 'invalidate');

    await expect(service.getTenders(user)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(invalidateSpy).toHaveBeenCalledWith('token-alice');
    await moduleRef.close();
  });

  it('does not cache PERMISSION_DENIED so newly granted users receive data on next call', async () => {
    const fetchSheetRanges = vi
      .fn()
      .mockResolvedValueOnce({
        status: 'PERMISSION_DENIED',
        spreadsheetId: 't-id',
        reason: 'FORBIDDEN',
      })
      .mockResolvedValueOnce({
        status: 'OK',
        ranges: {
          'Thông tin gói thầu!A1:S': [],
          'Ban nhap thong tin VTTH!A1:N': [],
        },
      });

    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const first = await service.getTenders(user);
    expect(first.status).toBe('PERMISSION_DENIED');

    const second = await service.getTenders(user);
    expect(second.status).toBe('OK');
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

    await moduleRef.close();
  });

  it('returns NOT_CONFIGURED cleanly without calling Sheets when SPREADSHEET_CHEMICAL_TENDERS_ID is empty', async () => {
    const fetchSheetRanges = vi.fn();
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed, 't-id', '');

    const res = await service.getChemicalTenders(user);
    expect(res).toMatchObject({
      status: 'NOT_CONFIGURED',
      spreadsheetId: '',
      screen: 'chemical-tenders',
    });
    expect(fetchSheetRanges).not.toHaveBeenCalled();

    await moduleRef.close();
  });

  it('fetches and parses HCXN ranges via getChemicalTenders', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        'Thông tin gói thầu!A1:T': [],
        'Ban nhap thong tin HCXN!A1:U': [],
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const result = await service.getChemicalTenders(user);
    expect(result.status).toBe('OK');
    expect(fetchSheetRanges).toHaveBeenCalledWith('token-alice', 'hc-id', [
      'Thông tin gói thầu!A1:T',
      'Ban nhap thong tin HCXN!A1:U',
    ]);

    await moduleRef.close();
  });
});
