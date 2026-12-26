import { CACHE_MANAGER, CacheModule } from '@nestjs/cache-manager';
import {
  BadGatewayException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import type { Cache } from 'cache-manager';
import { GOOGLE_TOKEN_VERIFIER } from '../auth/google-token-verifier.port';
import { TokenSessionService } from '../auth/token-session.service';
import { appConfig } from '../config';
import { workerEnvStorage } from '../config/worker-env.context';
import { SettingsModule } from '../settings/settings.module';
import {
  CONFIG_CACHE_KEY,
  SheetConfigService,
} from '../settings/sheet-config.service';
import type { SheetSettingsResponse } from '../settings/sheet-config.types';
import { NestSheetCacheAdapter } from '../sheets/nest-sheet-cache.adapter';
import { SHEET_CACHE_PORT } from '../sheets/sheet-cache.port';
import {
  SHEET_FEED_PORT,
  type SheetFeedPort,
  type SheetFetchResult,
} from '../sheets/sheet-feed.port';
import { createMemoryKv } from '../testing/memory-kv';
import {
  MAIN_CATALOG_RANGE,
  MAIN_INBOUND_RANGE,
  MAIN_OUTBOUND_RANGE,
  MAIN_SUMMARY_RANGE,
  MainWarehouseService,
} from './main-warehouse.service';

function storedConfigWithCatalogRange(catalogRange: string) {
  return {
    summaryDate: '2026-10-01',
    updatedAt: '2026-10-01T00:00:00.000Z',
    sheets: {
      retailWarehouse: {
        spreadsheetId: 'r-id',
        summaryRange: 'XNT_KHOLE!A1:Z',
        historyRange: 'nhap_su_dung kho le!A1:O',
      },
      mainWarehouse: {
        spreadsheetId: 'm-id',
        summaryRange: MAIN_SUMMARY_RANGE,
        inboundRange: MAIN_INBOUND_RANGE,
        outboundRange: MAIN_OUTBOUND_RANGE,
        catalogRange,
      },
      tenders: {
        spreadsheetId: 't-id',
        contractsRange: 'Thông tin gói thầu!A1:S',
        itemsRange: 'Ban nhap thong tin VTTH!A1:N',
      },
    },
  };
}

const MINIMAL_TONG_HOP: string[][] = [
  [
    'Mã VT',
    'Tên dùng chung',
    'Tên thương mại',
    'Quy cách',
    'ĐVT',
    'Tồn đầu',
    'Nhập',
    'Xuất',
    'Tồn cuối',
    'Giá trị tồn cuối',
    'Số hợp đồng',
  ],
  [
    'URE019',
    'Dây dẫn niệu quản',
    'Dây JJ 6Fr',
    'Cái',
    'Cái',
    '20',
    '10',
    '10',
    '20',
    '5.000.000,00',
    'HD26-02',
  ],
];

const MINIMAL_NHAP_KHO: string[][] = [
  [
    'STT',
    'Ngày nhập',
    'Số hóa đơn',
    'Số chứng từ',
    'ID vật tư',
    'Tên vật tư / hóa chất',
    'Lô date',
    'Hạn sử dụng',
    ' Số lượng ',
    ' Đơn giá ',
    ' Thành tiền ',
    'Đơn vị tính',
  ],
  [
    '1',
    '10/10/2026',
    'INV-1',
    'PN-1',
    'URE019',
    'Dây dẫn niệu quản',
    'LO-1',
    '15/06/2027',
    '10',
    '250.000',
    '2.500.000',
    'Cái',
  ],
];

const MINIMAL_XUAT_KHO: string[][] = [
  [
    'STT',
    'Ngày sử dụng',
    'Số phiếu',
    'ID VT',
    'Tên vật tư / hóa chất',
    'Loại vật tư',
    'Khoa phòng',
    'Đơn vị tính',
    'Số lượng sử dụng',
    'Đơn giá',
    'Giá trị sử dụng',
    'Ghi chú',
  ],
  [
    '1',
    '12/10/2026',
    'PX-1',
    'ure019',
    'Dây dẫn niệu quản',
    'Vật tư',
    'Kho lẻ tây y',
    'Cái',
    '10',
    '250.000',
    '2.500.000',
    '',
  ],
];

const MINIMAL_DM_VAT_TU: string[][] = [
  ['DANH MỤC VẬT TƯ'],
  [],
  ['Mã VT', 'Tên vật tư', 'ĐVT', 'Loại vật tư'],
  ['  ure019  ', 'Dây dẫn niệu quản', 'Cái', 'Hóa chất'],
  ['ABC999', 'Vật tư chỉ có trong danh mục', 'Cái', 'Vật tư'],
];

const DM_VAT_TU_WITHOUT_CATEGORY_COLUMN: string[][] = [
  ['Mã VT', 'Tên vật tư', 'ĐVT'],
  ['URE019', 'Dây dẫn niệu quản', 'Cái'],
];

const XUAT_KHO_WITH_MAY001: string[][] = [
  MINIMAL_XUAT_KHO[0],
  MINIMAL_XUAT_KHO[1],
  [
    '2',
    '12/10/2026',
    'PX-2',
    'MAY001',
    'Giấy in nhiệt 5,5 cm',
    'Vật tư',
    'Khoa Nội',
    'Cuộn',
    '5',
    '50.000',
    '250.000',
    '',
  ],
];

const TWO_ROW_TONG_HOP: string[][] = [
  MINIMAL_TONG_HOP[0],
  MINIMAL_TONG_HOP[1],
  [
    'MAY001',
    'Giấy in nhiệt 5,5 cm',
    'Giấy in nhiệt',
    'Cuộn',
    'Cuộn',
    '30',
    '0',
    '5',
    '25',
    '250.000',
    'HD26-04',
  ],
];

describe('MainWarehouseService', () => {
  const user = {
    sub: 'sub-alice',
    email: 'alice@hospital.vn',
    accessToken: 'token-alice',
  };

  async function buildService(
    sheetFeed: SheetFeedPort,
    mainId = 'm-id',
    settingsOverride?: SheetSettingsResponse,
  ) {
    process.env.SPREADSHEET_MAIN_ID = mainId;

    const builder = Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
        SettingsModule,
      ],
      providers: [
        MainWarehouseService,
        TokenSessionService,
        { provide: SHEET_CACHE_PORT, useClass: NestSheetCacheAdapter },
        { provide: SHEET_FEED_PORT, useValue: sheetFeed },
        {
          provide: GOOGLE_TOKEN_VERIFIER,
          useValue: { verify: vi.fn() },
        },
      ],
    });

    if (settingsOverride) {
      builder.overrideProvider(SheetConfigService).useValue({
        getSettings: async () => settingsOverride,
      });
    }

    const moduleRef: TestingModule = await builder.compile();

    return {
      moduleRef,
      service: moduleRef.get(MainWarehouseService),
      tokenSessions: moduleRef.get(TokenSessionService),
    };
  }

  it('returns NOT_CONFIGURED cleanly without calling Sheets when SPREADSHEET_MAIN_ID is empty', async () => {
    const fetchSheetRanges = vi.fn();
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed, '');

    const listRes = await service.getMainWarehouse(user);
    expect(listRes).toMatchObject({
      status: 'NOT_CONFIGURED',
      spreadsheetId: '',
      screen: 'main-warehouse',
    });

    const historyRes = await service.getItemHistory(user, 'URE019');
    expect(historyRes).toMatchObject({
      status: 'NOT_CONFIGURED',
      spreadsheetId: '',
      screen: 'main-warehouse',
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

    await expect(service.getMainWarehouse(user)).rejects.toThrow(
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
        spreadsheetId: 'm-id',
        reason: 'FORBIDDEN',
      })
      .mockResolvedValueOnce({
        status: 'OK',
        ranges: {
          [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
          [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
          [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
          [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
        },
      });

    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const denied = await service.getMainWarehouse(user);
    expect(denied).toMatchObject({
      status: 'PERMISSION_DENIED',
      screen: 'main-warehouse',
      spreadsheetId: 'm-id',
    });

    const ok = await service.getMainWarehouse(user);
    expect(ok.status).toBe('OK');
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

    await moduleRef.close();
  });

  it('caches raw grids per user, supports history filtering, and bypasses cache on refresh', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
        [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const list = await service.getMainWarehouse(user);
    expect(list.status).toBe('OK');
    if (list.status === 'OK') {
      expect(list.items[0].closingValueVnd).toBe(5_000_000);
    }

    const history = await service.getItemHistory(user, 'ure019');
    expect(history.status).toBe('OK');
    if (history.status === 'OK') {
      expect(history.inboundReceipts).toHaveLength(1);
      expect(history.outboundDispatches).toHaveLength(1);
    }

    expect(fetchSheetRanges).toHaveBeenCalledTimes(1);

    await service.getMainWarehouse(user, { refresh: true });
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

    await moduleRef.close();
  });

  it('reads the summary, inbound, outbound and catalogue ranges in a single sheet read', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
        [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    await service.getMainWarehouse(user);

    expect(fetchSheetRanges).toHaveBeenCalledTimes(1);
    expect(fetchSheetRanges).toHaveBeenCalledWith('token-alice', 'm-id', [
      MAIN_SUMMARY_RANGE,
      MAIN_INBOUND_RANGE,
      MAIN_OUTBOUND_RANGE,
      MAIN_CATALOG_RANGE,
    ]);

    await moduleRef.close();
  });

  it('reads the catalogue range configured in sheet settings instead of the default', async () => {
    const kv = createMemoryKv();
    kv.store.set(
      'settings:sheets:v1',
      JSON.stringify(storedConfigWithCatalogRange('DM_VatTu!A5:K500')),
    );

    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
        'DM_VatTu!A5:K500': MINIMAL_DM_VAT_TU,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      await service.getMainWarehouse(user);
    });

    expect(fetchSheetRanges).toHaveBeenCalledTimes(1);
    expect(fetchSheetRanges).toHaveBeenCalledWith('token-alice', 'm-id', [
      MAIN_SUMMARY_RANGE,
      MAIN_INBOUND_RANGE,
      MAIN_OUTBOUND_RANGE,
      'DM_VatTu!A5:K500',
    ]);

    await moduleRef.close();
  });

  it('re-reads the sheet when the configured catalogue range changes', async () => {
    const kv = createMemoryKv();
    kv.store.set(
      'settings:sheets:v1',
      JSON.stringify(storedConfigWithCatalogRange(MAIN_CATALOG_RANGE)),
    );

    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
        [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
        'DM_VatTu!A5:K500': MINIMAL_DM_VAT_TU,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);
    const cache = moduleRef.get<Cache>(CACHE_MANAGER);

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      await service.getMainWarehouse(user);
    });
    expect(fetchSheetRanges).toHaveBeenCalledTimes(1);

    kv.store.set(
      'settings:sheets:v1',
      JSON.stringify(storedConfigWithCatalogRange('DM_VatTu!A5:K500')),
    );
    await cache.del(CONFIG_CACHE_KEY);

    await workerEnvStorage.run({ env: { MED_CONFIG_KV: kv } }, async () => {
      await service.getMainWarehouse(user);
    });

    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

    await moduleRef.close();
  });

  it('maps the catalogue category onto each item and never falls back to the outbound sheet', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: TWO_ROW_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: XUAT_KHO_WITH_MAY001,
        [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const list = await service.getMainWarehouse(user);

    expect(list.status).toBe('OK');
    if (list.status === 'OK') {
      expect(list.items.map((item) => [item.maVt, item.category])).toEqual([
        ['URE019', 'Hóa chất'],
        ['MAY001', ''],
      ]);
    }

    await moduleRef.close();
  });

  it('keeps serving the table when the catalogue cannot be parsed', async () => {
    const warnSpy = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
        [MAIN_CATALOG_RANGE]: DM_VAT_TU_WITHOUT_CATEGORY_COLUMN,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const list = await service.getMainWarehouse(user);

    expect(list.status).toBe('OK');
    if (list.status === 'OK') {
      expect(list.items).toHaveLength(1);
      expect(list.items[0].maVt).toBe('URE019');
      expect(list.items[0].category).toBe('');
    }
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('DM_VatTu'),
    );

    warnSpy.mockRestore();
    await moduleRef.close();
  });

  it('keeps serving the table when the catalogue tab is missing from the sheet', async () => {
    const warnSpy = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    // Google trả 400 cho TOÀN BỘ batch khi một range trỏ tới tab không tồn tại
    // → adapter ném BadGatewayException thay vì trả về status.
    const fetchSheetRanges = vi
      .fn()
      .mockImplementation(
        async (
          _accessToken: string,
          _spreadsheetId: string,
          ranges: readonly string[],
        ): Promise<SheetFetchResult> => {
          if (ranges.includes(MAIN_CATALOG_RANGE)) {
            throw new BadGatewayException(
              'Google Sheets batchGet failed with status 400',
            );
          }
          return {
            status: 'OK',
            ranges: {
              [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
              [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
              [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
            },
          };
        },
      );

    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const list = await service.getMainWarehouse(user);

    expect(list.status).toBe('OK');
    if (list.status === 'OK') {
      expect(list.items).toHaveLength(1);
      expect(list.items[0].maVt).toBe('URE019');
      expect(list.items[0].category).toBe('');
    }

    // Lần đọc đầy đủ (4 range) thất bại → thử lại với 3 range chắc chắn có.
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);
    expect(fetchSheetRanges).toHaveBeenNthCalledWith(1, 'token-alice', 'm-id', [
      MAIN_SUMMARY_RANGE,
      MAIN_INBOUND_RANGE,
      MAIN_OUTBOUND_RANGE,
      MAIN_CATALOG_RANGE,
    ]);
    expect(fetchSheetRanges).toHaveBeenNthCalledWith(2, 'token-alice', 'm-id', [
      MAIN_SUMMARY_RANGE,
      MAIN_INBOUND_RANGE,
      MAIN_OUTBOUND_RANGE,
    ]);

    // Cảnh báo phải nêu rõ range danh mục bị hỏng.
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining(MAIN_CATALOG_RANGE),
    );

    warnSpy.mockRestore();
    await moduleRef.close();
  });

  it('recovers the catalogue once the tab is fixed and the screen is refreshed', async () => {
    const warnSpy = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    let catalogueTabBroken = true;
    const gridsByRange: Record<string, string[][]> = {
      [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
      [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
      [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
      [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
    };
    const fetchSheetRanges = vi
      .fn()
      .mockImplementation(
        async (
          _accessToken: string,
          _spreadsheetId: string,
          ranges: readonly string[],
        ): Promise<SheetFetchResult> => {
          if (catalogueTabBroken && ranges.includes(MAIN_CATALOG_RANGE)) {
            throw new BadGatewayException(
              'Google Sheets batchGet failed with status 400',
            );
          }
          const grids: Record<string, string[][]> = {};
          for (const range of ranges) {
            grids[range] = gridsByRange[range] ?? [];
          }
          return { status: 'OK', ranges: grids };
        },
      );

    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const broken = await service.getMainWarehouse(user);
    expect(broken.status).toBe('OK');
    if (broken.status === 'OK') {
      expect(broken.items[0].category).toBe('');
    }

    catalogueTabBroken = false;

    const refreshed = await service.getMainWarehouse(user, { refresh: true });
    expect(refreshed.status).toBe('OK');
    if (refreshed.status === 'OK') {
      expect(refreshed.items[0].category).toBe('Hóa chất');
    }

    warnSpy.mockRestore();
    await moduleRef.close();
  });

  it('lets the error propagate when the three-range retry fails as well', async () => {
    const warnSpy = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    const fetchSheetRanges = vi
      .fn()
      .mockRejectedValue(
        new BadGatewayException(
          'Google Sheets batchGet failed with status 400',
        ),
      );

    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    await expect(service.getMainWarehouse(user)).rejects.toThrow(
      BadGatewayException,
    );
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

    warnSpy.mockRestore();
    await moduleRef.close();
  });

  it('names the configured catalogue tab in the warning when the catalogue is broken', async () => {
    const warnSpy = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    const configuredCatalogRange = 'DanhMucVT!A1:K';
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
        [configuredCatalogRange]: DM_VAT_TU_WITHOUT_CATEGORY_COLUMN,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const settingsOverride = {
      summaryDate: '2026-10-01',
      sheets: {
        mainWarehouse: {
          spreadsheetId: 'm-id',
          summaryRange: MAIN_SUMMARY_RANGE,
          inboundRange: MAIN_INBOUND_RANGE,
          outboundRange: MAIN_OUTBOUND_RANGE,
          catalogRange: configuredCatalogRange,
        },
      },
    } as unknown as SheetSettingsResponse;
    const { moduleRef, service } = await buildService(
      sheetFeed,
      'm-id',
      settingsOverride,
    );

    const list = await service.getMainWarehouse(user);

    expect(list.status).toBe('OK');
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('DanhMucVT'));
    expect(warnSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('DM_VatTu'),
    );

    warnSpy.mockRestore();
    await moduleRef.close();
  });

  it('falls back to the default catalogue range when settings omit it', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
        [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    // Cấu hình cũ chưa có ô range danh mục.
    const withoutCatalogRange = {
      summaryDate: '2026-10-01',
      sheets: {
        mainWarehouse: {
          spreadsheetId: 'm-id',
          summaryRange: MAIN_SUMMARY_RANGE,
          inboundRange: MAIN_INBOUND_RANGE,
          outboundRange: MAIN_OUTBOUND_RANGE,
        },
      },
    } as unknown as SheetSettingsResponse;
    const { moduleRef, service } = await buildService(
      sheetFeed,
      'm-id',
      withoutCatalogRange,
    );

    await service.getMainWarehouse(user);

    expect(fetchSheetRanges).toHaveBeenCalledWith('token-alice', 'm-id', [
      MAIN_SUMMARY_RANGE,
      MAIN_INBOUND_RANGE,
      MAIN_OUTBOUND_RANGE,
      MAIN_CATALOG_RANGE,
    ]);

    await moduleRef.close();
  });

  it('re-reads all four tabs when refresh=true is requested', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: MINIMAL_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: MINIMAL_XUAT_KHO,
        [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    await service.getMainWarehouse(user);
    expect(fetchSheetRanges).toHaveBeenCalledTimes(1);

    await service.getMainWarehouse(user, { refresh: true });

    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);
    expect(fetchSheetRanges).toHaveBeenNthCalledWith(2, 'token-alice', 'm-id', [
      MAIN_SUMMARY_RANGE,
      MAIN_INBOUND_RANGE,
      MAIN_OUTBOUND_RANGE,
      MAIN_CATALOG_RANGE,
    ]);

    await moduleRef.close();
  });

  it('returns the catalogue category on the drill-down item', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: TWO_ROW_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: XUAT_KHO_WITH_MAY001,
        [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const history = await service.getItemHistory(user, 'ure019');

    expect(history.status).toBe('OK');
    if (history.status === 'OK') {
      expect(history.item).toMatchObject({
        maVt: 'URE019',
        category: 'Hóa chất',
      });
    }

    await moduleRef.close();
  });

  it('fetches BC_SU_DUNG_CAC_KHOA_KHO_CHINH department usage from retailWarehouse fallback and caches per user', async () => {
    const prevRetail = process.env.SPREADSHEET_RETAIL_ID;
    process.env.SPREADSHEET_RETAIL_ID = 'r-id';
    try {
      const fetchSheetRanges = vi.fn().mockResolvedValue({
        status: 'OK',
        ranges: {
          'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA1:AF': [
            [
              'STT',
              'Khoa phòng',
              'Giá trị sử dụng vật tư',
              'Giá trị sử dụng y dụng cụ',
              'Giá trị sử dụng hóa chất',
              'Tổng cộng',
            ],
            ['1', 'Khoa Nội', '1.000.000', '200.000', '300.000', ''],
          ],
        },
      });
      const sheetFeed: SheetFeedPort = {
        fetchSheetRanges,
        checkAccess: vi.fn(),
      };
      const { moduleRef, service } = await buildService(sheetFeed);

      const first = await service.getDepartmentUsage(user);
      const second = await service.getDepartmentUsage(user);

      expect(fetchSheetRanges).toHaveBeenCalledTimes(1);
      expect(fetchSheetRanges).toHaveBeenCalledWith('token-alice', 'r-id', [
        'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA1:AF',
      ]);
      expect(first.status).toBe('OK');
      if (first.status === 'OK') {
        expect(first.items[0]).toMatchObject({
          department: 'Khoa Nội',
          totalValueVnd: 1500000,
        });
      }
      expect(second).toEqual(first);

      await moduleRef.close();
    } finally {
      process.env.SPREADSHEET_RETAIL_ID = prevRetail;
    }
  });

  it('returns monthly department report reusing cached XuatKho snapshot without extra fetch', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [MAIN_SUMMARY_RANGE]: TWO_ROW_TONG_HOP,
        [MAIN_INBOUND_RANGE]: MINIMAL_NHAP_KHO,
        [MAIN_OUTBOUND_RANGE]: XUAT_KHO_WITH_MAY001,
        [MAIN_CATALOG_RANGE]: MINIMAL_DM_VAT_TU,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    await service.getMainWarehouse(user);
    const report = await service.getMonthlyDepartmentReport(user);

    expect(fetchSheetRanges).toHaveBeenCalledTimes(1);
    expect(report.status).toBe('OK');

    await moduleRef.close();
  });
});
