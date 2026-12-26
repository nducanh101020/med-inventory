import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { TokenSessionService } from '../auth/token-session.service';
import {
  MAIN_CATALOG_RANGE,
  MAIN_DEPT_USAGE_RANGE,
  MAIN_INBOUND_RANGE,
  MAIN_OUTBOUND_RANGE,
  MAIN_SUMMARY_RANGE,
} from '../settings/sheet-config.constants';
import { SheetConfigService } from '../settings/sheet-config.service';
import {
  SHEET_CACHE_PORT,
  type SheetCachePort,
} from '../sheets/sheet-cache.port';
import {
  SHEET_FEED_PORT,
  type SheetFeedPort,
  type SheetFetchResult,
} from '../sheets/sheet-feed.port';
import {
  buildMainHistory,
  buildMainMonthlyDepartmentReport,
  buildMainWarehouseDataset,
  parseMainCatalog,
  parseMainDepartmentUsage,
  resolveCatalogTabName,
} from './main-warehouse.parser';
import type {
  MainCatalogMap,
  MainDepartmentUsageItem,
  MainDepartmentUsageResponse,
  MainDepartmentUsageTotals,
  MainHistoryFilter,
  MainHistoryResponse,
  MainMonthlyDepartmentReportResponse,
  MainWarehouseResponse,
} from './main-warehouse.types';

export {
  MAIN_CATALOG_RANGE,
  MAIN_INBOUND_RANGE,
  MAIN_OUTBOUND_RANGE,
  MAIN_SUMMARY_RANGE,
};

export interface MainWarehouseOptions {
  refresh?: boolean;
}

export interface MainHistoryOptions extends MainHistoryFilter {
  refresh?: boolean;
}

interface CachedMainSnapshot {
  cachedAt: string;
  tongHopGrid: string[][];
  nhapKhoGrid: string[][];
  xuatKhoGrid: string[][];
  /** Tab danh mục `DM_VatTu`: nguồn duy nhất của "Loại vật tư". */
  dmVatTuGrid: string[][];
}

interface CachedDepartmentUsageSnapshot {
  cachedAt: string;
  items: MainDepartmentUsageItem[];
  totals: MainDepartmentUsageTotals;
}
/** Mô tả lỗi để ghi log cảnh báo mà không làm sập màn hình. */
function describeFailure(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

@Injectable()
export class MainWarehouseService {
  private readonly logger = new Logger(MainWarehouseService.name);

  constructor(
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
    private readonly sheetConfig: SheetConfigService,
  ) {}

  async getMainWarehouse(
    user: AuthenticatedUser,
    options: MainWarehouseOptions = {},
  ): Promise<MainWarehouseResponse> {
    const loaded = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (loaded.status !== 'OK') {
      return loaded.errorResponse;
    }

    const { spreadsheetId, summaryDate, catalogTabName, snapshot } = loaded;
    const dataset = buildMainWarehouseDataset(
      snapshot.tongHopGrid,
      snapshot.nhapKhoGrid,
      summaryDate,
      this.resolveCatalog(snapshot, catalogTabName),
    );

    return {
      status: 'OK',
      ...dataset,
      meta: {
        spreadsheetId,
        cachedAt: snapshot.cachedAt,
      },
    };
  }

  async getItemHistory(
    user: AuthenticatedUser,
    maVt: string,
    options: MainHistoryOptions = {},
  ): Promise<MainHistoryResponse> {
    const loaded = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (loaded.status !== 'OK') {
      return loaded.errorResponse;
    }

    const { spreadsheetId, summaryDate, catalogTabName, snapshot } = loaded;
    const filter: MainHistoryFilter = {
      from: options.from,
      to: options.to,
      department: options.department,
    };
    const history = buildMainHistory(
      snapshot.tongHopGrid,
      snapshot.nhapKhoGrid,
      snapshot.xuatKhoGrid,
      maVt,
      summaryDate,
      filter,
      this.resolveCatalog(snapshot, catalogTabName),
    );

    return {
      status: 'OK',
      maVt: maVt.trim(),
      ...history,
      meta: {
        spreadsheetId,
        cachedAt: snapshot.cachedAt,
        ...(filter.from ? { from: filter.from } : {}),
        ...(filter.to ? { to: filter.to } : {}),
        ...(filter.department ? { department: filter.department } : {}),
      },
    };
  }

  async getDepartmentUsage(
    user: AuthenticatedUser,
    options: MainWarehouseOptions = {},
  ): Promise<MainDepartmentUsageResponse> {
    const settings = await this.sheetConfig.getSettings();
    const spreadsheetId =
      settings.sheets.mainWarehouse.departmentUsageSpreadsheetId;
    const range =
      settings.sheets.mainWarehouse.departmentUsageRange ||
      MAIN_DEPT_USAGE_RANGE;

    if (!spreadsheetId) {
      return {
        status: 'NOT_CONFIGURED',
        spreadsheetId: '',
        screen: 'main-warehouse',
        message:
          'Chưa cấu hình Google Sheet chứa tab BC_SU_DUNG_CAC_KHOA_KHO_CHINH.',
      };
    }

    const cacheKey = `main-dept-usage:${spreadsheetId}:${range}`;
    try {
      const snapshot = await this.sheetCache.getOrLoadForUser<
        CachedDepartmentUsageSnapshot | null
      >(
        user.sub,
        cacheKey,
        async () => {
          const result = await this.sheetFeed.fetchSheetRanges(
            user.accessToken,
            spreadsheetId,
            [range],
          );

          if (result.status === 'UNAUTHENTICATED') {
            return this.tokenSessions.invalidateAndThrow(user.accessToken);
          }

          if (result.status === 'PERMISSION_DENIED') {
            return null;
          }

          const parsed = parseMainDepartmentUsage(result.ranges[range] ?? []);
          return {
            cachedAt: new Date().toISOString(),
            ...parsed,
          };
        },
        { bypassCache: options.refresh ?? false },
      );

      if (snapshot === null) {
        return {
          status: 'PERMISSION_DENIED',
          spreadsheetId,
          screen: 'main-warehouse',
          message:
            'Bạn không có quyền truy cập sheet BC_SU_DUNG_CAC_KHOA_KHO_CHINH hoặc chưa được chia sẻ file nguồn.',
        };
      }

      return {
        status: 'OK',
        items: snapshot.items,
        totals: snapshot.totals,
        meta: {
          spreadsheetId,
          range,
          cachedAt: snapshot.cachedAt,
        },
      };
    } catch (error) {
      this.logger.warn(
        `Cannot read department usage range "${range}" from "${spreadsheetId}": ${describeFailure(error)}`,
      );
      return {
        status: 'ERROR',
        spreadsheetId,
        screen: 'main-warehouse',
        message:
          'Không thể đọc dữ liệu sử dụng khoa/phòng từ tab BC_SU_DUNG_CAC_KHOA_KHO_CHINH.',
      };
    }
  }

  async getMonthlyDepartmentReport(
    user: AuthenticatedUser,
    options: MainWarehouseOptions & { month?: string } = {},
  ): Promise<MainMonthlyDepartmentReportResponse> {
    const loaded = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (loaded.status !== 'OK') {
      return loaded.errorResponse;
    }

    const { spreadsheetId, catalogTabName, snapshot } = loaded;
    const report = buildMainMonthlyDepartmentReport(
      snapshot.xuatKhoGrid,
      this.resolveCatalog(snapshot, catalogTabName),
      options.month,
    );

    return {
      status: 'OK',
      ...report,
      meta: {
        spreadsheetId,
        cachedAt: snapshot.cachedAt,
      },
    };
  }

  private async loadRawSnapshot(
    user: AuthenticatedUser,
    refresh: boolean,
  ): Promise<
    | {
        status: 'OK';
        spreadsheetId: string;
        summaryDate: string;
        catalogTabName: string;
        snapshot: CachedMainSnapshot;
      }
    | {
        status: 'UNAVAILABLE';
        errorResponse: {
          status: 'PERMISSION_DENIED' | 'NOT_CONFIGURED';
          spreadsheetId: string;
          screen: 'main-warehouse';
          message: string;
        };
      }
  > {
    const settings = await this.sheetConfig.getSettings();
    const {
      spreadsheetId,
      summaryRange,
      inboundRange,
      outboundRange,
      catalogRange: configuredCatalogRange,
    } = settings.sheets.mainWarehouse;
    // Cấu hình lưu từ trước khi có ô range danh mục → dùng range mặc định.
    const catalogRange = configuredCatalogRange || MAIN_CATALOG_RANGE;
    // Cảnh báo danh mục phải nêu đúng tab đang cấu hình, không phải tên mặc định.
    const catalogTabName = resolveCatalogTabName(catalogRange);
    const summaryDate = settings.summaryDate;

    if (!spreadsheetId) {
      return {
        status: 'UNAVAILABLE',
        errorResponse: {
          status: 'NOT_CONFIGURED',
          spreadsheetId: '',
          screen: 'main-warehouse',
          message:
            'Chưa cấu hình Google Sheet Kho Chính. Vui lòng thiết lập trong /settings.',
        },
      };
    }

    const coreRanges = [summaryRange, inboundRange, outboundRange];
    const cacheKey = `main:${spreadsheetId}:${summaryRange}|${inboundRange}|${outboundRange}|${catalogRange}:${summaryDate}`;
    const snapshot = await this.sheetCache.getOrLoadForUser<
      CachedMainSnapshot | null
    >(
      user.sub,
      cacheKey,
      async () => {
        const result = await this.fetchRangesWithOptionalCatalog(
          user.accessToken,
          spreadsheetId,
          coreRanges,
          catalogRange,
        );

        if (result.status === 'UNAUTHENTICATED') {
          return this.tokenSessions.invalidateAndThrow(user.accessToken);
        }

        if (result.status === 'PERMISSION_DENIED') {
          return null;
        }

        return {
          cachedAt: new Date().toISOString(),
          tongHopGrid: result.ranges[summaryRange] ?? [],
          nhapKhoGrid: result.ranges[inboundRange] ?? [],
          xuatKhoGrid: result.ranges[outboundRange] ?? [],
          dmVatTuGrid: result.ranges[catalogRange] ?? [],
        };
      },
      { bypassCache: refresh },
    );

    if (snapshot === null) {
      return {
        status: 'UNAVAILABLE',
        errorResponse: this.buildPermissionDenied(spreadsheetId),
      };
    }

    return { status: 'OK', spreadsheetId, summaryDate, catalogTabName, snapshot };
  }

  /**
   * Đọc 4 range (tổng hợp + nhập + xuất + danh mục) trong **một** lần gọi batchGet.
   *
   * Danh mục là bản COPY THỦ CÔNG do bệnh viện quản lý, nên tab danh mục rất dễ
   * bị đổi tên hoặc xoá. Khi đó Google từ chối **cả batch** → nếu không xử lý,
   * màn hình Kho Chính sập hoàn toàn (spec user story 16).
   *
   * Vì vậy: lần đọc đầy đủ bị adapter TỪ CHỐI (ném lỗi) → ghi cảnh báo nêu rõ
   * range danh mục rồi thử lại **một lần** với 3 range chắc chắn còn tồn tại.
   * Danh mục rỗng → mọi dòng hiển thị `-`.
   *
   * `UNAUTHENTICATED` / `PERMISSION_DENIED` là **status trả về**, không phải lỗi
   * ném ra → giữ nguyên hành vi hiện tại (invalidate token / trả PERMISSION_DENIED).
   * Nếu lần thử lại với 3 range cũng lỗi → lỗi ném ra như hiện tại.
   */
  private async fetchRangesWithOptionalCatalog(
    accessToken: string,
    spreadsheetId: string,
    coreRanges: readonly string[],
    catalogRange: string,
  ): Promise<SheetFetchResult> {
    try {
      return await this.sheetFeed.fetchSheetRanges(accessToken, spreadsheetId, [
        ...coreRanges,
        catalogRange,
      ]);
    } catch (error) {
      this.logger.warn(
        `Cannot read the material catalogue range "${catalogRange}" together with the main warehouse ranges (${describeFailure(error)}). Retrying without the catalogue range.`,
      );
      return this.sheetFeed.fetchSheetRanges(
        accessToken,
        spreadsheetId,
        coreRanges,
      );
    }
  }

  /**
   * Đọc danh mục "Loại vật tư" từ tab danh mục — nguồn DUY NHẤT của trường này.
   *
   * Danh mục hỏng (thiếu cột, tab đổi tên) KHÔNG được làm sập màn hình Kho Chính:
   * ghi cảnh báo nêu rõ tab + cột bị thiếu rồi tiếp tục với danh mục rỗng, mọi dòng
   * hiển thị rỗng.
   */
  private resolveCatalog(
    snapshot: CachedMainSnapshot,
    catalogTabName: string,
  ): MainCatalogMap {
    const { catalog, warning } = parseMainCatalog(
      snapshot.dmVatTuGrid,
      catalogTabName,
    );
    if (warning) {
      this.logger.warn(warning);
    }
    return catalog;
  }

  private buildPermissionDenied(spreadsheetId: string): {
    status: 'PERMISSION_DENIED';
    spreadsheetId: string;
    screen: 'main-warehouse';
    message: string;
  } {
    return {
      status: 'PERMISSION_DENIED',
      spreadsheetId,
      screen: 'main-warehouse',
      message:
        'Bạn không có quyền truy cập file Kho chính trên Google Sheets hoặc file không tồn tại.',
    };
  }
}
