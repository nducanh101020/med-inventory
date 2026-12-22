import { Inject, Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { TokenSessionService } from '../auth/token-session.service';
import {
  RETAIL_HISTORY_RANGE,
  RETAIL_SUMMARY_RANGE,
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
  buildRetailHistory,
  buildRetailWarehouseDataset,
} from './retail-warehouse.parser';
import type {
  RetailDateRange,
  RetailHistoryFilter,
  RetailHistoryResponse,
  RetailWarehouseResponse,
} from './retail-warehouse.types';

export { RETAIL_HISTORY_RANGE, RETAIL_SUMMARY_RANGE };

export interface RetailWarehouseOptions extends RetailDateRange {
  refresh?: boolean;
}

export interface RetailHistoryOptions extends RetailHistoryFilter {
  refresh?: boolean;
}

interface CachedRetailSnapshot {
  cachedAt: string;
  summaryGrid: string[][];
  historyGrid: string[][];
}

@Injectable()
export class RetailWarehouseService {
  constructor(
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
    private readonly sheetConfig: SheetConfigService,
  ) {}

  async getRetailWarehouse(
    user: AuthenticatedUser,
    options: RetailWarehouseOptions = {},
  ): Promise<RetailWarehouseResponse> {
    const loaded = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (loaded.status !== 'OK') {
      return loaded.errorResponse;
    }

    const { spreadsheetId, snapshot } = loaded;
    const range: RetailDateRange = { from: options.from, to: options.to };
    const dataset = buildRetailWarehouseDataset(
      snapshot.summaryGrid,
      snapshot.historyGrid,
      range,
    );

    return {
      status: 'OK',
      ...dataset,
      meta: this.buildMeta(spreadsheetId, snapshot.cachedAt, range),
    };
  }

  async getItemHistory(
    user: AuthenticatedUser,
    idVt: string,
    options: RetailHistoryOptions = {},
  ): Promise<RetailHistoryResponse> {
    const loaded = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (loaded.status !== 'OK') {
      return loaded.errorResponse;
    }

    const { spreadsheetId, snapshot } = loaded;
    const filter: RetailHistoryFilter = {
      from: options.from,
      to: options.to,
      department: options.department,
    };
    const history = buildRetailHistory(
      snapshot.summaryGrid,
      snapshot.historyGrid,
      idVt,
      filter,
    );

    return {
      status: 'OK',
      idVt: idVt.trim(),
      ...history,
      meta: this.buildMeta(spreadsheetId, snapshot.cachedAt, filter),
    };
  }

  private async loadRawSnapshot(
    user: AuthenticatedUser,
    refresh: boolean,
  ): Promise<
    | {
        status: 'OK';
        spreadsheetId: string;
        snapshot: CachedRetailSnapshot;
      }
    | {
        status: 'UNAVAILABLE';
        errorResponse: {
          status: 'PERMISSION_DENIED' | 'NOT_CONFIGURED';
          spreadsheetId: string;
          screen: 'retail-warehouse';
          message: string;
        };
      }
  > {
    const { spreadsheetId, summaryRange, historyRange } = (
      await this.sheetConfig.getSettings()
    ).sheets.retailWarehouse;

    if (!spreadsheetId) {
      return {
        status: 'UNAVAILABLE',
        errorResponse: {
          status: 'NOT_CONFIGURED',
          spreadsheetId: '',
          screen: 'retail-warehouse',
          message:
            'Chưa cấu hình Google Sheet Kho Lẻ. Vui lòng thiết lập trong /settings.',
        },
      };
    }

    const cacheKey = `retail:${spreadsheetId}:${summaryRange}|${historyRange}`;
    const snapshot = await this.sheetCache.getOrLoadForUser<
      CachedRetailSnapshot | null
    >(
      user.sub,
      cacheKey,
      async () => {
        const result = await this.sheetFeed.fetchSheetRanges(
          user.accessToken,
          spreadsheetId,
          [summaryRange, historyRange],
        );

        if (result.status === 'UNAUTHENTICATED') {
          return this.tokenSessions.invalidateAndThrow(user.accessToken);
        }

        if (result.status === 'PERMISSION_DENIED') {
          return null;
        }

        return {
          cachedAt: new Date().toISOString(),
          summaryGrid: result.ranges[summaryRange] ?? [],
          historyGrid: result.ranges[historyRange] ?? [],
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

    return { status: 'OK', spreadsheetId, snapshot };
  }

  private buildMeta(
    spreadsheetId: string,
    cachedAt: string,
    filter: RetailHistoryFilter,
  ) {
    return {
      spreadsheetId,
      cachedAt,
      ...(filter.from ? { from: filter.from } : {}),
      ...(filter.to ? { to: filter.to } : {}),
      ...(filter.department ? { department: filter.department } : {}),
    };
  }

  private buildPermissionDenied(spreadsheetId: string): {
    status: 'PERMISSION_DENIED';
    spreadsheetId: string;
    screen: 'retail-warehouse';
    message: string;
  } {
    return {
      status: 'PERMISSION_DENIED',
      spreadsheetId,
      screen: 'retail-warehouse',
      message:
        'Bạn không có quyền truy cập file Kho lẻ trên Google Sheets hoặc file không tồn tại.',
    };
  }
}
