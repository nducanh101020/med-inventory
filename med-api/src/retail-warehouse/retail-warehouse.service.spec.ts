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
import {
  RETAIL_HISTORY_RANGE,
  RETAIL_SUMMARY_RANGE,
  RetailWarehouseService,
} from './retail-warehouse.service';

const MINIMAL_XNT_KHOLE: string[][] = [
  ['I. TỔNG HỢP THEO VẬT TƯ / HÓA CHẤT'],
  [],
  [],
  [],
  ['BÁO CÁO KHO LẺ'],
  [
    'ID VT',
    'Tên vật tư / hóa chất',
    'Loại vật tư',
    'ĐVT',
    'Đơn giá',
    'Tồn đầu kỳ',
    'Nhập trong kỳ',
    'Khoa Nội',
    'Khoa Ngoại',
    'Tổng hoàn trả',
    'Số lượng sử dụng kho lẻ',
    ' Giá trị sử dụng ',
    'Tồn cuối kỳ',
    'Giá trị tồn cuối',
    'Tồn gốc KL (01/10)',
    'STT',
  ],
  [
    'BOM049',
    'Bơm tiêm MPV 5ml',
    '',
    'Cái',
    '1.000',
    '20',
    '0',
    '5',
    '0',
    '0',
    '5',
    '5.000',
    '15',
    '15.000',
    '20',
    '1',
  ],
];

const MINIMAL_NHAP_SU_DUNG: string[][] = [
  [
    'STT',
    'Ngày tháng năm',
    'Số phiếu',
    'ID VT',
    'Tên vật tư/hóa chất',
    'Loại vật tư',
    'Khoa/Phòng sử dụng',
    'Số lượng xuất dùng',
    'Số lượng không hoàn',
    'Đơn giá',
    'Giá trị sử dụng',
    'Người nhập',
    'Ghi chú',
    'Mã DMC',
    'Tên danh mục dùng chung',
  ],
  [
    '1',
    '10/10/2025',
    'PX01',
    'bom049',
    'Bơm tiêm MPV 5ml',
    'Vật tư',
    'Khoa Nội',
    '2',
    '2',
    '1.000',
    '2.000',
    'Lan',
    'DA LIỄU - tủ trực',
    'DMC',
    'Bơm tiêm',
  ],
  [
    '2',
    '20/10/2025',
    'PX02',
    'BOM049',
    'Bơm tiêm MPV 5ml',
    'Vật tư',
    'Khoa Ngoại',
    '3',
    '3',
    '1.000',
    '3.000',
    'Lan',
    'TMH',
    'DMC',
    'Bơm tiêm',
  ],
];

describe('RetailWarehouseService', () => {
  const user = {
    sub: 'sub-bob',
    email: 'bob@hospital.vn',
    accessToken: 'token-bob',
  };

  async function buildService(sheetFeed: SheetFeedPort, retailId = 'r-id') {
    process.env.SPREADSHEET_RETAIL_ID = retailId;

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
        SettingsModule,
      ],
      providers: [
        RetailWarehouseService,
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
      service: moduleRef.get(RetailWarehouseService),
      tokenSessions: moduleRef.get(TokenSessionService),
    };
  }

  it('returns NOT_CONFIGURED cleanly without calling Sheets when SPREADSHEET_RETAIL_ID is empty', async () => {
    const fetchSheetRanges = vi.fn();
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed, '');

    const listRes = await service.getRetailWarehouse(user);
    expect(listRes).toMatchObject({
      status: 'NOT_CONFIGURED',
      spreadsheetId: '',
      screen: 'retail-warehouse',
    });

    const historyRes = await service.getItemHistory(user, 'BOM049');
    expect(historyRes).toMatchObject({
      status: 'NOT_CONFIGURED',
      spreadsheetId: '',
      screen: 'retail-warehouse',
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

    await expect(service.getRetailWarehouse(user)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(invalidateSpy).toHaveBeenCalledWith('token-bob');
    await moduleRef.close();
  });

  it('does not cache PERMISSION_DENIED so newly granted users receive data on next call', async () => {
    const fetchSheetRanges = vi
      .fn()
      .mockResolvedValueOnce({
        status: 'PERMISSION_DENIED',
        spreadsheetId: 'r-id',
        reason: 'FORBIDDEN',
      })
      .mockResolvedValueOnce({
        status: 'OK',
        ranges: {
          [RETAIL_SUMMARY_RANGE]: MINIMAL_XNT_KHOLE,
          [RETAIL_HISTORY_RANGE]: MINIMAL_NHAP_SU_DUNG,
        },
      });

    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const first = await service.getRetailWarehouse(user);
    expect(first).toMatchObject({
      status: 'PERMISSION_DENIED',
      screen: 'retail-warehouse',
      spreadsheetId: 'r-id',
    });

    const second = await service.getRetailWarehouse(user);
    expect(second.status).toBe('OK');
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

    await moduleRef.close();
  });

  it('caches raw grids per user, filters date windows in memory, and supports history + refresh', async () => {
    const fetchSheetRanges = vi.fn().mockResolvedValue({
      status: 'OK',
      ranges: {
        [RETAIL_SUMMARY_RANGE]: MINIMAL_XNT_KHOLE,
        [RETAIL_HISTORY_RANGE]: MINIMAL_NHAP_SU_DUNG,
      },
    });
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges,
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed);

    const full = await service.getRetailWarehouse(user);
    expect(full.status).toBe('OK');
    if (full.status === 'OK') {
      expect(full.items[0].category).toBe('Chưa phân loại');
      expect(full.items[0].totalAmountVnd).toBe(5000);
    }

    const filtered = await service.getRetailWarehouse(user, {
      from: '2025-10-15',
      to: '2025-10-31',
    });
    expect(filtered.status).toBe('OK');
    if (filtered.status === 'OK') {
      expect(filtered.items[0].totalAmountVnd).toBe(3000);
    }

    const history = await service.getItemHistory(user, 'BOM049', {
      from: '2025-10-01',
      to: '2025-10-15',
    });
    expect(history.status).toBe('OK');
    if (history.status === 'OK') {
      expect(history.transactions).toHaveLength(1);
      expect(history.transactions[0].noteBadges).toEqual(['Da liễu', 'Tủ trực']);
      expect(history.totals.totalUsageValueVnd).toBe(2000);
    }

    expect(fetchSheetRanges).toHaveBeenCalledTimes(1);

    await service.getRetailWarehouse(user, { refresh: true });
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

    await moduleRef.close();
  });
});
