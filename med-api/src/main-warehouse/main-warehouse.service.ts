import {
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { TokenSessionService } from '../auth/token-session.service';
import {
  MAIN_CATALOG_RANGE,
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
} from '../sheets/sheet-feed.port';
import {
  buildMainHistory,
  buildMainWarehouseDataset,
  parseMainCatalog,
} from './main-warehouse.parser';
import type {
  MainCatalogMap,
  MainHistoryFilter,
  MainHistoryResponse,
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
    const { spreadsheetId, summaryDate, snapshot } = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (snapshot === null) {
      return this.buildPermissionDenied(spreadsheetId);
    }

    const dataset = buildMainWarehouseDataset(
      snapshot.tongHopGrid,
      snapshot.nhapKhoGrid,
      summaryDate,
      this.resolveCatalog(snapshot),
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
    const { spreadsheetId, summaryDate, snapshot } = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (snapshot === null) {
      return this.buildPermissionDenied(spreadsheetId);
    }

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
      this.resolveCatalog(snapshot),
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

  private async loadRawSnapshot(
    user: AuthenticatedUser,
    refresh: boolean,
  ): Promise<{
    spreadsheetId: string;
    summaryDate: string;
    snapshot: CachedMainSnapshot | null;
  }> {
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
    const summaryDate = settings.summaryDate;

    if (!spreadsheetId) {
      throw new ServiceUnavailableException(
        'SPREADSHEET_MAIN_ID is not configured',
      );
    }

    const cacheKey = `main:${spreadsheetId}:${summaryRange}|${inboundRange}|${outboundRange}|${catalogRange}:${summaryDate}`;
    const snapshot = await this.sheetCache.getOrLoadForUser<
      CachedMainSnapshot | null
    >(
      user.sub,
      cacheKey,
      async () => {
        const result = await this.sheetFeed.fetchSheetRanges(
          user.accessToken,
          spreadsheetId,
          [summaryRange, inboundRange, outboundRange, catalogRange],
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

    return { spreadsheetId, summaryDate, snapshot };
  }

  /**
   * Đọc danh mục "Loại vật tư" từ tab `DM_VatTu` — nguồn DUY NHẤT của trường này.
   *
   * Danh mục hỏng (thiếu cột, tab đổi tên) KHÔNG được làm sập màn hình Kho Chính:
   * ghi cảnh báo nêu rõ tab + cột bị thiếu rồi tiếp tục với danh mục rỗng, mọi dòng
   * hiển thị rỗng.
   */
  private resolveCatalog(snapshot: CachedMainSnapshot): MainCatalogMap {
    const { catalog, warning } = parseMainCatalog(snapshot.dmVatTuGrid);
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
