import { CacheModule } from '@nestjs/cache-manager';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { GOOGLE_TOKEN_VERIFIER } from '../auth/google-token-verifier.port';
import { TokenSessionService } from '../auth/token-session.service';
import { appConfig } from '../config';
import { SettingsModule } from '../settings/settings.module';
import { NestSheetCacheAdapter } from '../sheets/nest-sheet-cache.adapter';
import { SHEET_CACHE_PORT } from '../sheets/sheet-cache.port';
import {
  SHEET_FEED_PORT,
  type SheetFeedPort,
  type SheetFetchResult,
} from '../sheets/sheet-feed.port';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  async function createTestHarness(
    sheetFeed: SheetFeedPort,
    ids: { retailId?: string; mainId?: string } = {},
  ) {
    process.env.SPREADSHEET_RETAIL_ID = ids.retailId ?? 'retail-sheet-1';
    process.env.SPREADSHEET_MAIN_ID = ids.mainId ?? 'main-sheet-1';
    process.env.SPREADSHEET_TENDERS_ID = 'tenders-sheet-1';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
        SettingsModule,
      ],
      providers: [
        { provide: SHEET_FEED_PORT, useValue: sheetFeed },
        { provide: SHEET_CACHE_PORT, useClass: NestSheetCacheAdapter },
        {
          provide: GOOGLE_TOKEN_VERIFIER,
          useValue: { verifyAccessToken: vi.fn() },
        },
        TokenSessionService,
        DashboardService,
      ],
    }).compile();

    return {
      service: moduleRef.get(DashboardService),
    };
  }

  const testUser = {
    sub: 'user-1',
    email: 'kho@hospital.vn',
    accessToken: 'token-123',
  };

  it('loads retail history + XuatKho without BAO_CAO_TOAN_VIEN and caches per user unless refresh=true', async () => {
    const fetchSheetRanges = vi.fn<SheetFeedPort['fetchSheetRanges']>(
      async (_token, spreadsheetId): Promise<SheetFetchResult> => {
        if (spreadsheetId === 'retail-sheet-1') {
          return {
            status: 'OK',
            ranges: {
              'nhap_su_dung kho le!A1:O': [
                ['STT', 'Ngày sử dụng', 'Số phiếu', 'ID VT', 'Tên', 'Loại', 'Khoa phòng', 'SL', 'Hoàn', 'Đơn giá', 'Giá trị sử dụng'],
                ['1', '05/11/2026', 'KL1', 'DAY1', 'Dây', 'Vật tư', 'Khoa Nội', '2', '0', '1.000', '2.000'],
              ],
            },
          };
        }
        return {
          status: 'OK',
          ranges: {
            'XuatKho!A1:L': [
              ['STT', 'Ngày sử dụng', 'Số phiếu', 'ID VT', 'Tên', 'Loại', 'Khoa phòng', 'ĐVT', 'SL', 'Đơn giá', 'Giá trị sử dụng'],
              ['1', '05/11/2026', 'PX1', 'FLU009', 'Fluorocell', '', 'Khoa Xét nghiệm', 'Hộp', '1', '1.000', '1.000'],
            ],
          },
        };
      },
    );

    const { service } = await createTestHarness({
      fetchSheetRanges,
      checkAccess: vi.fn(),
    });

    const first = await service.getOverview(testUser);
    expect(first.hospitalReport).toEqual({
      status: 'EMPTY',
      message: 'Báo cáo BAO_CAO_TOAN_VIEN tạm ẩn trên Dashboard.',
    });
    expect(first.crossDepartmentUsage.totalUsageVnd).toBe(3_000);
    expect(first.monthlyDepartmentUsage).toEqual({
      months: ['2026-11'],
      departments: [
        {
          department: 'Khoa Xét nghiệm',
          totalUsageValueVnd: 1_000,
          totalCatalogCount: 1,
          points: [{ month: '2026-11', usageValueVnd: 1_000, catalogCount: 1 }],
        },
      ],
      totalUsageVnd: 1_000,
      totalCatalogCount: 1,
      mainSourceStatus: 'OK',
    });
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);
    expect(fetchSheetRanges).toHaveBeenCalledWith(
      'token-123',
      'retail-sheet-1',
      ['nhap_su_dung kho le!A1:O'],
    );
    expect(fetchSheetRanges).toHaveBeenCalledWith(
      'token-123',
      'main-sheet-1',
      ['XuatKho!A1:L'],
    );
    for (const [, , ranges] of fetchSheetRanges.mock.calls) {
      expect(ranges).not.toContain('BAO_CAO_TOAN_VIEN!A1:AA');
    }

    // Cached call
    await service.getOverview(testUser);
    expect(fetchSheetRanges).toHaveBeenCalledTimes(2);

    // Bypass cache with refresh=true
    await service.getOverview(testUser, { refresh: true });
    expect(fetchSheetRanges).toHaveBeenCalledTimes(4);
  });

  it('gracefully degrades when main warehouse returns PERMISSION_DENIED while retail succeeds', async () => {
    const fetchSheetRanges = vi.fn<SheetFeedPort['fetchSheetRanges']>(
      async (_token, spreadsheetId): Promise<SheetFetchResult> => {
        if (spreadsheetId === 'retail-sheet-1') {
          return {
            status: 'OK',
            ranges: {
              'nhap_su_dung kho le!A1:O': [
                ['STT', 'Ngày sử dụng', 'Số phiếu', 'ID VT', 'Tên', 'Loại', 'Khoa phòng', 'SL', 'Hoàn', 'Đơn giá', 'Giá trị sử dụng'],
                ['1', '05/11/2026', 'KL1', 'DAY1', 'Dây', 'Vật tư', 'Khoa Nội', '2', '0', '1.000', '2.000'],
              ],
            },
          };
        }
        return {
          status: 'PERMISSION_DENIED',
          spreadsheetId: 'main-sheet-1',
          reason: 'FORBIDDEN',
        };
      },
    );

    const { service } = await createTestHarness({
      fetchSheetRanges,
      checkAccess: vi.fn(),
    });

    const res = await service.getOverview(testUser);
    expect(res.crossDepartmentUsage.retailSourceStatus).toBe('OK');
    expect(res.crossDepartmentUsage.mainSourceStatus).toBe('PERMISSION_DENIED');
    expect(res.crossDepartmentUsage.totalRetailUsageVnd).toBe(2_000);
    expect(res.monthlyDepartmentUsage).toEqual({
      months: [],
      departments: [],
      totalUsageVnd: 0,
      totalCatalogCount: 0,
      mainSourceStatus: 'PERMISSION_DENIED',
    });
    expect(fetchSheetRanges).toHaveBeenCalledWith(
      'token-123',
      'retail-sheet-1',
      ['nhap_su_dung kho le!A1:O'],
    );
  });

  it('throws UnauthorizedException when Google Sheets returns UNAUTHENTICATED', async () => {
    const { service } = await createTestHarness({
      fetchSheetRanges: async () => ({ status: 'UNAUTHENTICATED' }),
      checkAccess: vi.fn(),
    });

    await expect(service.getOverview(testUser)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('returns NOT_CONFIGURED cleanly when retail or main spreadsheet ID is empty', async () => {
    const fetchSheetRanges = vi.fn<SheetFeedPort['fetchSheetRanges']>();
    const { service } = await createTestHarness(
      {
        fetchSheetRanges,
        checkAccess: vi.fn(),
      },
      { retailId: '', mainId: '' },
    );

    const res = await service.getOverview(testUser);
    expect(res.status).toBe('OK');
    expect(res.hospitalReport).toEqual({
      status: 'EMPTY',
      message: 'Báo cáo BAO_CAO_TOAN_VIEN tạm ẩn trên Dashboard.',
    });
    expect(res.crossDepartmentUsage.retailSourceStatus).toBe('NOT_CONFIGURED');
    expect(res.crossDepartmentUsage.mainSourceStatus).toBe('NOT_CONFIGURED');
    expect(res.monthlyDepartmentUsage).toEqual({
      months: [],
      departments: [],
      totalUsageVnd: 0,
      totalCatalogCount: 0,
      mainSourceStatus: 'NOT_CONFIGURED',
    });
    expect(fetchSheetRanges).not.toHaveBeenCalled();
  });
});
