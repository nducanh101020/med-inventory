import { CACHE_MANAGER, CacheModule } from '@nestjs/cache-manager';
import { BadRequestException } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { Cache } from 'cache-manager';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { appConfig } from '../config';
import type { KvNamespaceLike } from '../config/worker-env.context';
import { KvSheetConfigAdapter } from './kv-sheet-config.adapter';
import {
  normalizeSheetRange,
  parseSpreadsheetInput,
} from './sheet-config.schema';
import { SHEET_CONFIG_PORT } from './sheet-config.port';
import { SheetConfigService } from './sheet-config.service';

function createMemoryKv(): KvNamespaceLike & {
  store: Map<string, string>;
} {
  const store = new Map<string, string>();
  return {
    store,
    async get(key: string) {
      return store.get(key) ?? null;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
    async delete(key: string) {
      store.delete(key);
    },
  };
}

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

  it('loads env defaults, caches config in CACHE_MANAGER, updates via KV, and resets cleanly', async () => {
    process.env.SPREADSHEET_TENDERS_ID = 'tenders-default';
    process.env.SPREADSHEET_RETAIL_ID = 'retail-default';
    process.env.SPREADSHEET_MAIN_ID = 'main-default';

    const kv = createMemoryKv();
    const getSpy = vi.spyOn(kv, 'get');
    const adapter = new KvSheetConfigAdapter(() => kv);

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
      ],
      providers: [
        { provide: SHEET_CONFIG_PORT, useValue: adapter },
        SheetConfigService,
      ],
    }).compile();

    const service = moduleRef.get(SheetConfigService);
    const cache = moduleRef.get<Cache>(CACHE_MANAGER);
    const cacheDelSpy = vi.spyOn(cache, 'del');

    const initial = await service.getSettings();
    expect(initial.source).toBe('env-default');
    expect(initial.sheets.retailWarehouse.spreadsheetId).toBe('retail-default');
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

    // Second read should hit Nest CACHE_MANAGER rather than KV
    await service.getSettings();
    expect(getSpy).toHaveBeenCalledTimes(1);

    const updated = await service.updateSettings({
      summaryDate: '2026-12-31',
      sheets: {
        retailWarehouse: {
          spreadsheetLinkOrId:
            'https://docs.google.com/spreadsheets/d/retail-new-99/edit#gid=1',
          summaryRange: 'XNT_KHOLE!A3:Z500',
          historyRange: 'nhap_su_dung kho le!A2:O',
        },
        mainWarehouse: {
          spreadsheetLinkOrId: 'main-new-88',
          summaryRange: 'TongHop!A2:K',
          inboundRange: 'NhapKho!A1:L',
          outboundRange: 'XuatKho!A1:L',
        },
        tenders: {
          spreadsheetLinkOrId: 'tenders-new-77',
          contractsRange: 'Thông tin gói thầu!A1:S',
          itemsRange: 'Ban nhap thong tin VTTH!A1:N',
        },
      },
    });

    expect(cacheDelSpy).toHaveBeenCalledWith('config:sheets:v1');
    expect(updated.source).toBe('kv');
    expect(updated.summaryDate).toBe('2026-12-31');
    expect(updated.sheets.retailWarehouse.spreadsheetId).toBe('retail-new-99');
    expect(updated.sheets.retailWarehouse.summaryRange).toBe(
      'XNT_KHOLE!A3:Z500',
    );
    expect(kv.store.has('settings:sheets:v1')).toBe(true);

    const reset = await service.resetSettings();
    expect(reset.source).toBe('env-default');
    expect(reset.sheets.retailWarehouse.spreadsheetId).toBe('retail-default');
    expect(kv.store.has('settings:sheets:v1')).toBe(false);
  });

  it('falls back to isolated in-memory storage when KV binding is absent', async () => {
    process.env.SPREADSHEET_TENDERS_ID = 't-id';
    process.env.SPREADSHEET_RETAIL_ID = 'r-id';
    process.env.SPREADSHEET_MAIN_ID = 'm-id';

    const adapter = new KvSheetConfigAdapter(() => undefined);
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
      ],
      providers: [
        { provide: SHEET_CONFIG_PORT, useValue: adapter },
        SheetConfigService,
      ],
    }).compile();

    const service = moduleRef.get(SheetConfigService);
    const updated = await service.updateSettings({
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
        },
        tenders: {
          spreadsheetLinkOrId: 't-local',
          contractsRange: 'Thông tin gói thầu!A1:S',
          itemsRange: 'Ban nhap thong tin VTTH!A1:N',
        },
      },
    });

    expect(updated.source).toBe('kv');
    expect(updated.sheets.mainWarehouse.spreadsheetId).toBe('m-local');
  });
});
