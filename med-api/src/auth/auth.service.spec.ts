import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { appConfig } from '../config';
import { SettingsModule } from '../settings/settings.module';
import { NestSheetCacheAdapter } from '../sheets/nest-sheet-cache.adapter';
import { SHEET_CACHE_PORT } from '../sheets/sheet-cache.port';
import {
  SHEET_FEED_PORT,
  type SheetFeedPort,
} from '../sheets/sheet-feed.port';
import { AuthService } from './auth.service';
import { GOOGLE_TOKEN_VERIFIER } from './google-token-verifier.port';
import { TokenSessionService } from './token-session.service';

describe('AuthService', () => {
  const user = {
    sub: 'sub-1',
    email: 'duocsi@hospital.vn',
    name: 'Dược sĩ',
    accessToken: 'token-1',
  };

  async function buildService(
    sheetFeed: SheetFeedPort,
    ids: {
      tenders?: string;
      chemicalTenders?: string;
      retail?: string;
      main?: string;
    },
  ) {
    process.env.SPREADSHEET_TENDERS_ID = ids.tenders ?? '';
    process.env.SPREADSHEET_CHEMICAL_TENDERS_ID = ids.chemicalTenders ?? '';
    process.env.SPREADSHEET_RETAIL_ID = ids.retail ?? '';
    process.env.SPREADSHEET_MAIN_ID = ids.main ?? '';

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
        SettingsModule,
      ],
      providers: [
        AuthService,
        TokenSessionService,
        { provide: SHEET_CACHE_PORT, useClass: NestSheetCacheAdapter },
        { provide: SHEET_FEED_PORT, useValue: sheetFeed },
        { provide: GOOGLE_TOKEN_VERIFIER, useValue: { verify: vi.fn() } },
      ],
    }).compile();

    return {
      moduleRef,
      service: moduleRef.get(AuthService),
    };
  }

  it('returns NOT_CONFIGURED for empty spreadsheet IDs while probing configured modules', async () => {
    const checkAccess = vi.fn<SheetFeedPort['checkAccess']>(
      async (_token, spreadsheetId) => {
        if (spreadsheetId === 'tenders-1') {
          return { status: 'GRANTED', spreadsheetId };
        }
        return {
          status: 'PERMISSION_DENIED',
          spreadsheetId,
          reason: 'FORBIDDEN',
        };
      },
    );

    const { moduleRef, service } = await buildService(
      { fetchSheetRanges: vi.fn(), checkAccess },
      { tenders: 'tenders-1', retail: 'retail-1', main: '', chemicalTenders: '' },
    );

    const me = await service.getMe(user);

    expect(me.permissions).toEqual({
      tenders: { status: 'granted', spreadsheetId: 'tenders-1' },
      chemicalTenders: {
        status: 'denied',
        spreadsheetId: '',
        reason: 'NOT_CONFIGURED',
      },
      retailWarehouse: {
        status: 'denied',
        spreadsheetId: 'retail-1',
        reason: 'FORBIDDEN',
      },
      mainWarehouse: {
        status: 'denied',
        spreadsheetId: '',
        reason: 'NOT_CONFIGURED',
      },
    });
    expect(checkAccess).toHaveBeenCalledTimes(2);

    await moduleRef.close();
  });
});
