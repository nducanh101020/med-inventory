import { CACHE_MANAGER, CacheModule } from '@nestjs/cache-manager';
import { BadRequestException } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { Cache } from 'cache-manager';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { appConfig } from '../config';
import {
  type KvNamespaceLike,
  workerEnvStorage,
} from '../config/worker-env.context';
import { createMemoryKv } from '../testing/memory-kv';
import { KvSheetConfigAdapter } from './kv-sheet-config.adapter';
import {
  normalizeSheetRange,
  parseSpreadsheetInput,
  updateSheetSettingsSchema,
} from './sheet-config.schema';
import { SHEET_CONFIG_PORT } from './sheet-config.port';
import { CONFIG_CACHE_KEY, SheetConfigService } from './sheet-config.service';

describe('sheet-config schema helpers', () => {
  it('extracts spreadsheetId from full Google Sheets URLs and raw IDs', () => {
    expect(
      parseSpreadsheetInput(
        'https://docs.google.com/spreadsheets/d/1AbC-dEf_123456/edit?gid=0#gid=0',
      ),
    ).toBe('1AbC-dEf_123456');
    expect(parseSpreadsheetInput('  retail-sheet-01  ')).toBe(
      'retail-sheet-01',
    );
    expect(() =>
      parseSpreadsheetInput('https://example.com/not-a-sheet'),
    ).toThrow(BadRequestException);
  });

  it('normalizes A1 ranges starting at column A and rejects non-A start columns', () => {
    expect(normalizeSheetRange('XNT_KHOLE!a3:z500')).toBe('XNT_KHOLE!A3:Z500');
    expect(normalizeSheetRange("'nhap_su_dung kho le'!a1:o")).toBe(
      "'nhap_su_dung kho le'!A1:O",
    );
    expect(() => normalizeSheetRange('XNT_KHOLE!B1:Z')).toThrow(
      BadRequestException,
    );
  });
});

describe('SheetConfigService + KvSheetConfigAdapter', () => {
  const origEnv = {
    tenders: process.env.SPREADSHEET_TENDERS_ID,
    retail: process.env.SPREADSHEET_RETAIL_ID,
    main: process.env.SPREADSHEET_MAIN_ID,
  };

  afterEach(() => {
    process.env.SPREADSHEET_TENDERS_ID = origEnv.tenders;
    process.env.SPREADSHEET_RETAIL_ID = origEnv.retail;
    process.env.SPREADSHEET_MAIN_ID = origEnv.main;
  });

  async function buildTestingContext() {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
      ],
      providers: [
        { provide: SHEET_CONFIG_PORT, useClass: KvSheetConfigAdapter },
        SheetConfigService,
      ],
    }).compile();

    return {
      service: moduleRef.get(SheetConfigService),
      cache: moduleRef.get<Cache>(CACHE_MANAGER),
    };
  }

  it('loads env defaults, caches config in CACHE_MANAGER, updates via MED_CONFIG_KV, and resets cleanly', async () => {
    process.env.SPREADSHEET_TENDERS_ID = 'tenders-default';
    process.env.SPREADSHEET_RETAIL_ID = 'retail-default';
    process.env.SPREADSHEET_MAIN_ID = 'main-default';

    const kv = createMemoryKv();
    const getSpy = vi.spyOn(kv, 'get');
    const { service, cache } = await buildTestingContext();
    const cacheDelSpy = vi.spyOn(cache, 'del');

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const initial = await service.getSettings();
      expect(initial.source).toBe('env-default');
      expect(initial.sheets.retailWarehouse.spreadsheetId).toBe(
        'retail-default',
      );
      expect(initial.sheets.retailWarehouse.url).toBe(
        'https://docs.google.com/spreadsheets/d/retail-default/edit',
      );
      expect(initial.constants.lowStockThreshold).toBe(10);
      expect(initial.constants.criticalExpiryDays).toBe(90);
      expect(initial.constants.warningExpiryDays).toBe(180);
      expect(initial.constants.noteBadges).toEqual([
        'Da liễu',
        'RHM',
        'TMH',
        'Tủ trực',
      ]);

      // Second read hits Nest CACHE_MANAGER rather than KV
      await service.getSettings();
      expect(getSpy).toHaveBeenCalledTimes(1);

      const validated = updateSheetSettingsSchema.parse({
        summaryDate: '2026-12-31',
        sheets: {
          retailWarehouse: {
            spreadsheetLinkOrId:
              'https://docs.google.com/spreadsheets/d/retail-new-99/edit#gid=1',
            summaryRange: 'XNT_KHOLE!a3:z500',
            historyRange: 'nhap_su_dung kho le!A2:O',
          },
          mainWarehouse: {
            spreadsheetLinkOrId: 'main-new-88',
            summaryRange: 'TongHop!A2:K',
            inboundRange: 'NhapKho!A1:L',
            outboundRange: 'XuatKho!A1:L',
            catalogRange: 'DM_VatTu!A1:K',
          },
          tenders: {
            spreadsheetLinkOrId: 'tenders-new-77',
            contractsRange: 'Thông tin gói thầu!A1:S',
            itemsRange: 'Ban nhap thong tin VTTH!A1:N',
          },
        },
      });

      const updated = await service.updateSettings(validated);
      expect(cacheDelSpy).toHaveBeenCalledWith(CONFIG_CACHE_KEY);
      expect(updated.source).toBe('kv');
      expect(updated.summaryDate).toBe('2026-12-31');
      expect(updated.sheets.retailWarehouse.spreadsheetId).toBe(
        'retail-new-99',
      );
      expect(updated.sheets.retailWarehouse.summaryRange).toBe(
        'XNT_KHOLE!A3:Z500',
      );
      expect(kv.store.has('settings:sheets:v1')).toBe(true);

      const reset = await service.resetSettings();
      expect(reset.source).toBe('env-default');
      expect(reset.sheets.retailWarehouse.spreadsheetId).toBe(
        'retail-default',
      );
      expect(kv.store.has('settings:sheets:v1')).toBe(false);
    });
  });

  it('safely ignores corrupted KV JSON and transient KV read failures', async () => {
    process.env.SPREADSHEET_TENDERS_ID = 't-id';
    process.env.SPREADSHEET_RETAIL_ID = 'r-id';
    process.env.SPREADSHEET_MAIN_ID = 'm-id';

    const kv = createMemoryKv();
    kv.store.set('settings:sheets:v1', '{invalid-json');
    const { service, cache } = await buildTestingContext();

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const fromCorruptJson = await service.getSettings();
      expect(fromCorruptJson.source).toBe('env-default');
      expect(fromCorruptJson.sheets.mainWarehouse.spreadsheetId).toBe('m-id');
    });

    await cache.del(CONFIG_CACHE_KEY);
    const failingKv: KvNamespaceLike = {
      get: async () => {
        throw new Error('KV unavailable');
      },
      put: async () => undefined,
      delete: async () => undefined,
    };

    await workerEnvStorage.run(
      { env: { MED_CONFIG_KV: failingKv } },
      async () => {
        const fromKvError = await service.getSettings();
        expect(fromKvError.source).toBe('env-default');
      },
    );
  });

  it('keeps a stored config saved before the DM_VatTu range existed and falls back to the default catalog range', async () => {
    process.env.SPREADSHEET_TENDERS_ID = 't-id';
    process.env.SPREADSHEET_RETAIL_ID = 'r-id';
    process.env.SPREADSHEET_MAIN_ID = 'm-id';

    const kv = createMemoryKv();
    kv.store.set(
      'settings:sheets:v1',
      JSON.stringify({
        summaryDate: '2026-09-30',
        updatedAt: '2026-09-30T08:00:00.000Z',
        sheets: {
          retailWarehouse: {
            spreadsheetId: 'retail-stored',
            summaryRange: 'XNT_KHOLE!A1:Z',
            historyRange: 'nhap_su_dung kho le!A1:O',
          },
          mainWarehouse: {
            spreadsheetId: 'main-stored',
            summaryRange: 'TongHop!A1:K',
            inboundRange: 'NhapKho!A1:L',
            outboundRange: 'XuatKho!A1:L',
          },
          tenders: {
            spreadsheetId: 'tenders-stored',
            contractsRange: 'Thông tin gói thầu!A1:S',
            itemsRange: 'Ban nhap thong tin VTTH!A1:N',
          },
        },
      }),
    );

    const { service } = await buildTestingContext();

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const settings = await service.getSettings();

      // The stored config is NOT treated as corrupted: the hospital's own
      // spreadsheet IDs must survive instead of falling back to env defaults.
      expect(settings.source).toBe('kv');
      expect(settings.sheets.mainWarehouse.spreadsheetId).toBe('main-stored');
      expect(settings.sheets.retailWarehouse.spreadsheetId).toBe(
        'retail-stored',
      );
      expect(settings.sheets.tenders.spreadsheetId).toBe('tenders-stored');

      // The missing slot resolves to the DM_VatTu default range.
      expect(settings.sheets.mainWarehouse.catalogRange).toBe('DM_VatTu!A1:K');
    });
  });

  it('exposes the configured DM_VatTu catalog range from a stored config', async () => {
    process.env.SPREADSHEET_TENDERS_ID = 't-id';
    process.env.SPREADSHEET_RETAIL_ID = 'r-id';
    process.env.SPREADSHEET_MAIN_ID = 'm-id';

    const kv = createMemoryKv();
    kv.store.set(
      'settings:sheets:v1',
      JSON.stringify({
        summaryDate: '2026-09-30',
        updatedAt: '2026-09-30T08:00:00.000Z',
        sheets: {
          retailWarehouse: {
            spreadsheetId: 'retail-stored',
            summaryRange: 'XNT_KHOLE!A1:Z',
            historyRange: 'nhap_su_dung kho le!A1:O',
          },
          mainWarehouse: {
            spreadsheetId: 'main-stored',
            summaryRange: 'TongHop!A1:K',
            inboundRange: 'NhapKho!A1:L',
            outboundRange: 'XuatKho!A1:L',
            catalogRange: 'DM_VatTu!A2:K500',
          },
          tenders: {
            spreadsheetId: 'tenders-stored',
            contractsRange: 'Thông tin gói thầu!A1:S',
            itemsRange: 'Ban nhap thong tin VTTH!A1:N',
          },
        },
      }),
    );

    const { service } = await buildTestingContext();

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const settings = await service.getSettings();

      expect(settings.source).toBe('kv');
      expect(settings.sheets.mainWarehouse.catalogRange).toBe(
        'DM_VatTu!A2:K500',
      );
    });
  });

  it('rejects an update payload that omits the DM_VatTu catalog range', () => {
    expect(() =>
      updateSheetSettingsSchema.parse({
        summaryDate: '2026-10-01',
        sheets: {
          retailWarehouse: {
            spreadsheetLinkOrId: 'retail-sheet',
            summaryRange: 'XNT_KHOLE!A1:Z',
            historyRange: 'nhap_su_dung kho le!A1:O',
          },
          mainWarehouse: {
            spreadsheetLinkOrId: 'main-sheet',
            summaryRange: 'TongHop!A1:K',
            inboundRange: 'NhapKho!A1:L',
            outboundRange: 'XuatKho!A1:L',
          },
          tenders: {
            spreadsheetLinkOrId: 'tenders-sheet',
            contractsRange: 'Thông tin gói thầu!A1:S',
            itemsRange: 'Ban nhap thong tin VTTH!A1:N',
          },
        },
      }),
    ).toThrow();
  });

  it('rejects a malformed DM_VatTu catalog range', () => {
    const payload = {
      summaryDate: '2026-10-01',
      sheets: {
        retailWarehouse: {
          spreadsheetLinkOrId: 'retail-sheet',
          summaryRange: 'XNT_KHOLE!A1:Z',
          historyRange: 'nhap_su_dung kho le!A1:O',
        },
        mainWarehouse: {
          spreadsheetLinkOrId: 'main-sheet',
          summaryRange: 'TongHop!A1:K',
          inboundRange: 'NhapKho!A1:L',
          outboundRange: 'XuatKho!A1:L',
          catalogRange: 'DM_VatTu!A1:K',
        },
        tenders: {
          spreadsheetLinkOrId: 'tenders-sheet',
          contractsRange: 'Thông tin gói thầu!A1:S',
          itemsRange: 'Ban nhap thong tin VTTH!A1:N',
        },
      },
    };

    // Range must start at column A.
    expect(() =>
      updateSheetSettingsSchema.parse({
        ...payload,
        sheets: {
          ...payload.sheets,
          mainWarehouse: {
            ...payload.sheets.mainWarehouse,
            catalogRange: 'DM_VatTu!B1:K',
          },
        },
      }),
    ).toThrow();

    // Range must not be empty.
    expect(() =>
      updateSheetSettingsSchema.parse({
        ...payload,
        sheets: {
          ...payload.sheets,
          mainWarehouse: {
            ...payload.sheets.mainWarehouse,
            catalogRange: '   ',
          },
        },
      }),
    ).toThrow();
  });

  it('persists and returns the DM_VatTu catalog range from a valid update payload', async () => {
    process.env.SPREADSHEET_TENDERS_ID = 't-id';
    process.env.SPREADSHEET_RETAIL_ID = 'r-id';
    process.env.SPREADSHEET_MAIN_ID = 'm-id';

    const kv = createMemoryKv();
    const { service } = await buildTestingContext();

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const updated = await service.updateSettings(
        updateSheetSettingsSchema.parse({
          summaryDate: '2026-10-01',
          sheets: {
            retailWarehouse: {
              spreadsheetLinkOrId: 'retail-sheet',
              summaryRange: 'XNT_KHOLE!A1:Z',
              historyRange: 'nhap_su_dung kho le!A1:O',
            },
            mainWarehouse: {
              spreadsheetLinkOrId: 'main-sheet',
              summaryRange: 'TongHop!A1:K',
              inboundRange: 'NhapKho!A1:L',
              outboundRange: 'XuatKho!A1:L',
              catalogRange: 'DM_VatTu!A2:K500',
            },
            tenders: {
              spreadsheetLinkOrId: 'tenders-sheet',
              contractsRange: 'Thông tin gói thầu!A1:S',
              itemsRange: 'Ban nhap thong tin VTTH!A1:N',
            },
          },
        }),
      );

      expect(updated.sheets.mainWarehouse.catalogRange).toBe(
        'DM_VatTu!A2:K500',
      );

      const persisted = JSON.parse(
        kv.store.get('settings:sheets:v1') ?? '{}',
      ) as { sheets?: { mainWarehouse?: { catalogRange?: string } } };
      expect(persisted.sheets?.mainWarehouse?.catalogRange).toBe(
        'DM_VatTu!A2:K500',
      );
    });
  });

  it('falls back to isolated in-memory storage when KV binding is absent', async () => {
    process.env.SPREADSHEET_TENDERS_ID = 't-id';
    process.env.SPREADSHEET_RETAIL_ID = 'r-id';
    process.env.SPREADSHEET_MAIN_ID = 'm-id';

    const { service } = await buildTestingContext();
    const updated = await service.updateSettings(
      updateSheetSettingsSchema.parse({
        summaryDate: '2026-11-15',
        sheets: {
          retailWarehouse: {
            spreadsheetLinkOrId: 'r-local',
            summaryRange: 'XNT_KHOLE!A1:Z',
            historyRange: 'nhap_su_dung kho le!A1:O',
          },
          mainWarehouse: {
            spreadsheetLinkOrId: 'm-local',
            summaryRange: 'TongHop!A1:K',
            inboundRange: 'NhapKho!A1:L',
            outboundRange: 'XuatKho!A1:L',
            catalogRange: 'DM_VatTu!A1:K',
          },
          tenders: {
            spreadsheetLinkOrId: 't-local',
            contractsRange: 'Thông tin gói thầu!A1:S',
            itemsRange: 'Ban nhap thong tin VTTH!A1:N',
          },
        },
      }),
    );

    expect(updated.source).toBe('kv');
    expect(updated.sheets.mainWarehouse.spreadsheetId).toBe('m-local');
  });

  it('allows empty spreadsheetLinkOrId for all fixed modules, falls back empty ranges when unconfigured, and preserves KV persistence', async () => {
    process.env.SPREADSHEET_TENDERS_ID = 't-env';
    process.env.SPREADSHEET_RETAIL_ID = 'r-env';
    process.env.SPREADSHEET_MAIN_ID = 'm-env';

    const kv = createMemoryKv();
    const { service, cache } = await buildTestingContext();

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const validated = updateSheetSettingsSchema.parse({
        summaryDate: '2026-12-10',
        sheets: {
          retailWarehouse: {
            spreadsheetLinkOrId: '   ',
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
            spreadsheetLinkOrId: 'tenders-only-id',
            contractsRange: 'Thông tin gói thầu!A1:S',
            itemsRange: 'Ban nhap thong tin VTTH!A1:N',
          },
          chemicalTenders: {
            spreadsheetLinkOrId: '',
            contractsRange: '',
            itemsRange: '',
          },
        },
      });

      const updated = await service.updateSettings(validated);
      expect(updated.source).toBe('kv');
      expect(updated.sheets.retailWarehouse.spreadsheetId).toBe('');
      expect(updated.sheets.retailWarehouse.url).toBe('');
      expect(updated.sheets.retailWarehouse.summaryRange).toBe(
        'XNT_KHOLE!A1:Z',
      );
      expect(updated.sheets.retailWarehouse.historyRange).toBe(
        'nhap_su_dung kho le!A1:O',
      );
      expect(updated.sheets.mainWarehouse.spreadsheetId).toBe('');
      expect(updated.sheets.mainWarehouse.summaryRange).toBe('TongHop!A1:K');
      expect(updated.sheets.mainWarehouse.inboundRange).toBe('NhapKho!A1:L');
      expect(updated.sheets.mainWarehouse.outboundRange).toBe('XuatKho!A1:L');
      expect(updated.sheets.mainWarehouse.catalogRange).toBe('DM_VatTu!A1:K');
      expect(updated.sheets.tenders.spreadsheetId).toBe('tenders-only-id');
      expect(updated.sheets.chemicalTenders.spreadsheetId).toBe('');
      expect(updated.sheets.chemicalTenders.contractsRange).toBe(
        'Thông tin gói thầu!A1:T',
      );
      expect(updated.sheets.chemicalTenders.itemsRange).toBe(
        'Ban nhap thong tin HCXN!A1:U',
      );

      // Re-reading from KV after cache clear must retain the empty IDs (not drop KV)
      await cache.del(CONFIG_CACHE_KEY);
      const reloaded = await service.getSettings();
      expect(reloaded.source).toBe('kv');
      expect(reloaded.sheets.retailWarehouse.spreadsheetId).toBe('');
      expect(reloaded.sheets.mainWarehouse.spreadsheetId).toBe('');
      expect(reloaded.sheets.tenders.spreadsheetId).toBe('tenders-only-id');
      expect(reloaded.sheets.chemicalTenders.spreadsheetId).toBe('');
      expect(reloaded.sheets.tenderSources).toEqual([]);
    });

    // Still rejects malformed URLs or non-A ranges even when optional
    expect(() =>
      updateSheetSettingsSchema.parse({
        summaryDate: '2026-12-10',
        sheets: {
          retailWarehouse: {
            spreadsheetLinkOrId: 'https://example.com/bad-link',
            summaryRange: 'XNT_KHOLE!A1:Z',
            historyRange: 'nhap_su_dung kho le!A1:O',
          },
          mainWarehouse: {
            spreadsheetLinkOrId: '',
            summaryRange: 'TongHop!B1:K',
            inboundRange: 'NhapKho!A1:L',
            outboundRange: 'XuatKho!A1:L',
            catalogRange: 'DM_VatTu!A1:K',
          },
          tenders: {
            spreadsheetLinkOrId: '',
            contractsRange: 'Thông tin gói thầu!A1:S',
            itemsRange: 'Ban nhap thong tin VTTH!A1:N',
          },
        },
      }),
    ).toThrow();
  });

  it('defaults tenderSources to [] for env-default and legacy KV configs, persists valid tenderSources with preset defaults, and busts cache on save/reset', async () => {
    const kv = createMemoryKv();
    kv.store.set(
      'settings:sheets:v1',
      JSON.stringify({
        summaryDate: '2026-10-01',
        updatedAt: '2026-10-01T00:00:00.000Z',
        sheets: {
          retailWarehouse: {
            spreadsheetId: '',
            summaryRange: 'XNT_KHOLE!A1:Z',
            historyRange: 'nhap_su_dung kho le!A1:O',
          },
          mainWarehouse: {
            spreadsheetId: '',
            summaryRange: 'TongHop!A1:K',
            inboundRange: 'NhapKho!A1:L',
            outboundRange: 'XuatKho!A1:L',
          },
          tenders: {
            spreadsheetId: 't-legacy',
            contractsRange: 'Thông tin gói thầu!A1:S',
            itemsRange: 'Ban nhap thong tin VTTH!A1:N',
          },
        },
      }),
    );

    const { service, cache } = await buildTestingContext();
    const cacheDelSpy = vi.spyOn(cache, 'del');

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const legacy = await service.getSettings();
      expect(legacy.source).toBe('kv');
      expect(legacy.sheets.tenderSources).toEqual([]);

      const validated = updateSheetSettingsSchema.parse({
        summaryDate: '2026-12-15',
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
            spreadsheetLinkOrId: '',
            contractsRange: '',
            itemsRange: '',
          },
          tenderSources: [
            {
              id: 'goi-vtth-2027',
              name: 'Gói VTTH 2027',
              formatPreset: 'vtth',
              spreadsheetLinkOrId:
                'https://docs.google.com/spreadsheets/d/custom-vtth-2027/edit#gid=0',
              contractsRange: '',
              itemsRange: '',
              pinnedToSidebar: true,
            },
            {
              id: 'sinh-pham-2027',
              name: 'Sinh phẩm XN 2027',
              formatPreset: 'hcxn',
              spreadsheetLinkOrId: 'custom-hcxn-2027',
              contractsRange: 'Thông tin gói thầu!a2:t100',
              itemsRange: 'Ban nhap thong tin HCXN!a1:u200',
            },
          ],
        },
      });

      const updated = await service.updateSettings(validated);
      expect(cacheDelSpy).toHaveBeenCalledWith(CONFIG_CACHE_KEY);
      expect(updated.sheets.tenderSources).toEqual([
        {
          id: 'goi-vtth-2027',
          name: 'Gói VTTH 2027',
          formatPreset: 'vtth',
          spreadsheetId: 'custom-vtth-2027',
          url: 'https://docs.google.com/spreadsheets/d/custom-vtth-2027/edit',
          contractsRange: 'Thông tin gói thầu!A1:S',
          itemsRange: 'Ban nhap thong tin VTTH!A1:AA',
          pinnedToSidebar: true,
        },
        {
          id: 'sinh-pham-2027',
          name: 'Sinh phẩm XN 2027',
          formatPreset: 'hcxn',
          spreadsheetId: 'custom-hcxn-2027',
          url: 'https://docs.google.com/spreadsheets/d/custom-hcxn-2027/edit',
          contractsRange: 'Thông tin gói thầu!A2:T100',
          itemsRange: 'Ban nhap thong tin HCXN!A1:U200',
          pinnedToSidebar: false,
        },
      ]);

      await cache.del(CONFIG_CACHE_KEY);
      const reloaded = await service.getSettings();
      expect(reloaded.sheets.tenderSources).toEqual(updated.sheets.tenderSources);

      const reset = await service.resetSettings();
      expect(cacheDelSpy).toHaveBeenCalledWith(CONFIG_CACHE_KEY);
      expect(reset.sheets.tenderSources).toEqual([]);
    });
  });

  it('rejects duplicate ids, empty name/spreadsheetLinkOrId, and non-A ranges inside tenderSources', () => {
    const basePayload = {
      summaryDate: '2026-12-15',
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
          spreadsheetLinkOrId: '',
          contractsRange: '',
          itemsRange: '',
        },
      },
    };

    // Duplicate IDs
    expect(() =>
      updateSheetSettingsSchema.parse({
        ...basePayload,
        sheets: {
          ...basePayload.sheets,
          tenderSources: [
            {
              id: 'dup-id',
              name: 'Source A',
              formatPreset: 'vtth',
              spreadsheetLinkOrId: 'sheet-a',
              contractsRange: '',
              itemsRange: '',
            },
            {
              id: 'dup-id',
              name: 'Source B',
              formatPreset: 'hcxn',
              spreadsheetLinkOrId: 'sheet-b',
              contractsRange: '',
              itemsRange: '',
            },
          ],
        },
      }),
    ).toThrow();

    // Empty name
    expect(() =>
      updateSheetSettingsSchema.parse({
        ...basePayload,
        sheets: {
          ...basePayload.sheets,
          tenderSources: [
            {
              id: 'valid-id',
              name: '   ',
              formatPreset: 'vtth',
              spreadsheetLinkOrId: 'sheet-a',
              contractsRange: '',
              itemsRange: '',
            },
          ],
        },
      }),
    ).toThrow();

    // Empty spreadsheetLinkOrId
    expect(() =>
      updateSheetSettingsSchema.parse({
        ...basePayload,
        sheets: {
          ...basePayload.sheets,
          tenderSources: [
            {
              id: 'valid-id',
              name: 'Valid Name',
              formatPreset: 'vtth',
              spreadsheetLinkOrId: '   ',
              contractsRange: '',
              itemsRange: '',
            },
          ],
        },
      }),
    ).toThrow();

    // Non-A range
    expect(() =>
      updateSheetSettingsSchema.parse({
        ...basePayload,
        sheets: {
          ...basePayload.sheets,
          tenderSources: [
            {
              id: 'valid-id',
              name: 'Valid Name',
              formatPreset: 'vtth',
              spreadsheetLinkOrId: 'sheet-a',
              contractsRange: 'Thông tin gói thầu!B1:S',
              itemsRange: '',
            },
          ],
        },
      }),
    ).toThrow();
  });

  it('supports optional mainWarehouse departmentUsageSpreadsheetId and AA1:AF range with fallback to retailWarehouse', async () => {
    process.env.SPREADSHEET_RETAIL_ID = 'r-id';
    const kv = createMemoryKv();
    const { service, cache } = await buildTestingContext();

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const defaults = await service.getSettings();
      expect(defaults.sheets.mainWarehouse.departmentUsageSpreadsheetId).toBe(
        'r-id',
      );
      expect(defaults.sheets.mainWarehouse.departmentUsageRange).toBe(
        'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA1:AF',
      );

      const updated = await service.updateSettings(
        updateSheetSettingsSchema.parse({
          summaryDate: '2026-12-26',
          sheets: {
            retailWarehouse: {
              spreadsheetLinkOrId: 'r-stored',
              summaryRange: 'XNT_KHOLE!A1:Z',
              historyRange: 'nhap_su_dung kho le!A1:O',
            },
            mainWarehouse: {
              spreadsheetLinkOrId: 'm-stored',
              summaryRange: 'TongHop!A1:K',
              inboundRange: 'NhapKho!A1:L',
              outboundRange: 'XuatKho!A1:L',
              catalogRange: 'DM_VatTu!A1:K',
              departmentUsageSpreadsheetLinkOrId:
                'https://docs.google.com/spreadsheets/d/1MQ-z01_0atDbBD-y67lmwyrd7Hq-y8Dve5xVhfK8ons/edit?usp=drivesdk',
              departmentUsageRange: 'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA2:AF30',
            },
            tenders: {
              spreadsheetLinkOrId: 't-stored',
              contractsRange: 'Thông tin gói thầu!A1:S',
              itemsRange: 'Ban nhap thong tin VTTH!A1:N',
            },
          },
        }),
      );

      expect(updated.sheets.mainWarehouse.departmentUsageSpreadsheetId).toBe(
        '1MQ-z01_0atDbBD-y67lmwyrd7Hq-y8Dve5xVhfK8ons',
      );
      expect(updated.sheets.mainWarehouse.departmentUsageRange).toBe(
        'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA2:AF30',
      );

      await cache.del(CONFIG_CACHE_KEY);
      const reloaded = await service.getSettings();
      expect(reloaded.sheets.mainWarehouse.departmentUsageSpreadsheetId).toBe(
        '1MQ-z01_0atDbBD-y67lmwyrd7Hq-y8Dve5xVhfK8ons',
      );
      expect(reloaded.sheets.mainWarehouse.departmentUsageRange).toBe(
        'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA2:AF30',
      );
    });
  });

  it('defaults and persists optional invoiceRange on tenders and chemicalTenders', async () => {
    const kv = createMemoryKv();
    const { service, cache } = await buildTestingContext();

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const defaults = await service.getSettings();
      expect(defaults.sheets.tenders.invoiceRange).toBe('Hoa don - VT!A1:F');
      expect(defaults.sheets.chemicalTenders.invoiceRange).toBe(
        'Hoá đơn HC!A1:F',
      );

      const updated = await service.updateSettings(
        updateSheetSettingsSchema.parse({
          summaryDate: '2026-12-27',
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
              spreadsheetLinkOrId: 't-stored',
              contractsRange: 'Thông tin gói thầu!A1:S',
              itemsRange: 'Ban nhap thong tin VTTH!A1:N',
              invoiceRange: 'Hoá đơn VT!A1:G',
            },
            chemicalTenders: {
              spreadsheetLinkOrId: 'hc-stored',
              contractsRange: 'Thông tin gói thầu!A1:T',
              itemsRange: 'Ban nhap thong tin HCXN!A1:U',
              invoiceRange: 'Hoá đơn HC!A1:H',
            },
          },
        }),
      );

      expect(updated.sheets.tenders.invoiceRange).toBe('Hoá đơn VT!A1:G');
      expect(updated.sheets.chemicalTenders.invoiceRange).toBe(
        'Hoá đơn HC!A1:H',
      );

      await cache.del(CONFIG_CACHE_KEY);
      const reloaded = await service.getSettings();
      expect(reloaded.sheets.tenders.invoiceRange).toBe('Hoá đơn VT!A1:G');
      expect(reloaded.sheets.chemicalTenders.invoiceRange).toBe(
        'Hoá đơn HC!A1:H',
      );
    });
  });

  it('defaults and persists optional orderConfirmation spreadsheetId and range', async () => {
    const kv = createMemoryKv();
    const { service, cache } = await buildTestingContext();

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      const defaults = await service.getSettings();
      expect(defaults.sheets.orderConfirmation).toEqual({
        spreadsheetId: '',
        url: '',
        range: 'XacNhanGoiHang!A1:N',
      });

      const updated = await service.updateSettings(
        updateSheetSettingsSchema.parse({
          summaryDate: '2026-12-27',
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
              spreadsheetLinkOrId: '',
              contractsRange: '',
              itemsRange: '',
            },
            orderConfirmation: {
              spreadsheetLinkOrId:
                'https://docs.google.com/spreadsheets/d/order-log-sheet-1/edit',
              range: 'NhatKyGoiHang!A1:N',
            },
          },
        }),
      );

      expect(updated.sheets.orderConfirmation).toEqual({
        spreadsheetId: 'order-log-sheet-1',
        url: 'https://docs.google.com/spreadsheets/d/order-log-sheet-1/edit',
        range: 'NhatKyGoiHang!A1:N',
      });

      await cache.del(CONFIG_CACHE_KEY);
      const reloaded = await service.getSettings();
      expect(reloaded.sheets.orderConfirmation).toEqual(
        updated.sheets.orderConfirmation,
      );
    });
  });
});
