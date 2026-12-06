import { CacheModule } from '@nestjs/cache-manager';
import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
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
  MAIN_INBOUND_RANGE,
  MAIN_OUTBOUND_RANGE,
  MAIN_SUMMARY_RANGE,
  MainWarehouseService,
} from './main-warehouse.service';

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

describe('MainWarehouseService', () => {
  const user = {
    sub: 'sub-alice',
    email: 'alice@hospital.vn',
    accessToken: 'token-alice',
  };

  async function buildService(sheetFeed: SheetFeedPort, mainId = 'm-id') {
    process.env.SPREADSHEET_MAIN_ID = mainId;

    const moduleRef: TestingModule = await Test.createTestingModule({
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
    }).compile();

    return {
      moduleRef,
      service: moduleRef.get(MainWarehouseService),
      tokenSessions: moduleRef.get(TokenSessionService),
    };
  }

  it('throws ServiceUnavailableException when SPREADSHEET_MAIN_ID is not configured', async () => {
    const sheetFeed: SheetFeedPort = {
      fetchSheetRanges: vi.fn(),
      checkAccess: vi.fn(),
    };
    const { moduleRef, service } = await buildService(sheetFeed, '');

    await expect(service.getMainWarehouse(user)).rejects.toThrow(
      ServiceUnavailableException,
    );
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
});
