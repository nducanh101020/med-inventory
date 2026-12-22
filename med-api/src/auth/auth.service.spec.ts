import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { appConfig } from '../config';
import { workerEnvStorage } from '../config/worker-env.context';
import { updateSheetSettingsSchema } from '../settings/sheet-config.schema';
import { SheetConfigService } from '../settings/sheet-config.service';
import { SettingsModule } from '../settings/settings.module';
import { createMemoryKv } from '../testing/memory-kv';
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
    expect(me.tenderSources).toEqual([]);
    expect(checkAccess).toHaveBeenCalledTimes(2);

    await moduleRef.close();
  });

  it('probes tenderSources in parallel, preserves permissions matrix, and includes tenderSources spreadsheetIds in permission cache key', async () => {
    const checkAccess = vi.fn<SheetFeedPort['checkAccess']>(
      async (_token, spreadsheetId) => {
        if (spreadsheetId === 'custom-vtth-id' || spreadsheetId === 'tenders-1') {
          return { status: 'GRANTED', spreadsheetId };
        }
        if (spreadsheetId === 'custom-hcxn-updated') {
          return { status: 'GRANTED', spreadsheetId };
        }
        return {
          status: 'PERMISSION_DENIED',
          spreadsheetId,
          reason: 'FORBIDDEN',
        };
      },
    );

    const kv = createMemoryKv();
    const { moduleRef, service } = await buildService(
      { fetchSheetRanges: vi.fn(), checkAccess },
      { tenders: 'tenders-1', retail: '', main: '', chemicalTenders: '' },
    );
    const sheetConfig = moduleRef.get(SheetConfigService);

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      await sheetConfig.updateSettings(
        updateSheetSettingsSchema.parse({
          summaryDate: '2026-12-20',
          sheets: {
            retailWarehouse: {
              spreadsheetLinkOrId: '',
              summaryRange: '',
              historyRange: '',
            },
            mainWarehouse: {
              spreadsheetLinkOrId: '',
              summaryRange: '',
              inboundRange: '',
              outboundRange: '',
              catalogRange: '',
            },
            tenders: {
              spreadsheetLinkOrId: 'tenders-1',
              contractsRange: 'Thông tin gói thầu!A1:S',
              itemsRange: 'Ban nhap thong tin VTTH!A1:N',
            },
            tenderSources: [
              {
                id: 'goi-vtth-2027',
                name: 'Gói VTTH 2027',
                formatPreset: 'vtth',
                spreadsheetLinkOrId: 'custom-vtth-id',
                contractsRange: '',
                itemsRange: '',
                pinnedToSidebar: true,
              },
              {
                id: 'sinh-pham-2027',
                name: 'Sinh phẩm XN 2027',
                formatPreset: 'hcxn',
                spreadsheetLinkOrId: 'custom-hcxn-id',
                contractsRange: '',
                itemsRange: '',
                pinnedToSidebar: false,
              },
            ],
          },
        }),
      );

      const first = await service.getMe(user);
      expect(first.permissions.tenders).toEqual({
        status: 'granted',
        spreadsheetId: 'tenders-1',
      });
      expect(first.tenderSources).toEqual([
        {
          id: 'goi-vtth-2027',
          name: 'Gói VTTH 2027',
          formatPreset: 'vtth',
          spreadsheetId: 'custom-vtth-id',
          pinnedToSidebar: true,
          permission: { status: 'granted', spreadsheetId: 'custom-vtth-id' },
        },
        {
          id: 'sinh-pham-2027',
          name: 'Sinh phẩm XN 2027',
          formatPreset: 'hcxn',
          spreadsheetId: 'custom-hcxn-id',
          pinnedToSidebar: false,
          permission: {
            status: 'denied',
            spreadsheetId: 'custom-hcxn-id',
            reason: 'FORBIDDEN',
          },
        },
      ]);
      // 1 fixed configured module + 2 custom sources = 3 probes
      expect(checkAccess).toHaveBeenCalledTimes(3);

      // Cached on second read
      await service.getMe(user);
      expect(checkAccess).toHaveBeenCalledTimes(3);

      // Updating a tenderSource spreadsheetId busts the user permission cache key
      await sheetConfig.updateSettings(
        updateSheetSettingsSchema.parse({
          summaryDate: '2026-12-20',
          sheets: {
            retailWarehouse: {
              spreadsheetLinkOrId: '',
              summaryRange: '',
              historyRange: '',
            },
            mainWarehouse: {
              spreadsheetLinkOrId: '',
              summaryRange: '',
              inboundRange: '',
              outboundRange: '',
              catalogRange: '',
            },
            tenders: {
              spreadsheetLinkOrId: 'tenders-1',
              contractsRange: 'Thông tin gói thầu!A1:S',
              itemsRange: 'Ban nhap thong tin VTTH!A1:N',
            },
            tenderSources: [
              {
                id: 'goi-vtth-2027',
                name: 'Gói VTTH 2027',
                formatPreset: 'vtth',
                spreadsheetLinkOrId: 'custom-vtth-id',
                contractsRange: '',
                itemsRange: '',
                pinnedToSidebar: true,
              },
              {
                id: 'sinh-pham-2027',
                name: 'Sinh phẩm XN 2027',
                formatPreset: 'hcxn',
                spreadsheetLinkOrId: 'custom-hcxn-updated',
                contractsRange: '',
                itemsRange: '',
                pinnedToSidebar: true,
              },
            ],
          },
        }),
      );

      const second = await service.getMe(user);
      expect(checkAccess).toHaveBeenCalledTimes(6);
      expect(second.tenderSources?.[1]).toEqual({
        id: 'sinh-pham-2027',
        name: 'Sinh phẩm XN 2027',
        formatPreset: 'hcxn',
        spreadsheetId: 'custom-hcxn-updated',
        pinnedToSidebar: true,
        permission: {
          status: 'granted',
          spreadsheetId: 'custom-hcxn-updated',
        },
      });
    });

    await moduleRef.close();
  });
});
