import {
  Inject,
  Injectable,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { TokenSessionService } from '../auth/token-session.service';
import type { AppConfig } from '../config';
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
    private readonly configService: ConfigService,
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
    @Optional()
    @Inject(SheetConfigService)
    private readonly sheetConfig?: SheetConfigService,
  ) {}

  async getRetailWarehouse(
    user: AuthenticatedUser,
    options: RetailWarehouseOptions = {},
  ): Promise<RetailWarehouseResponse> {
    const { spreadsheetId, snapshot } = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (snapshot === null) {
      return this.buildPermissionDenied(spreadsheetId);
    }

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
    const { spreadsheetId, snapshot } = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (snapshot === null) {
      return this.buildPermissionDenied(spreadsheetId);
    }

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
  ): Promise<{ spreadsheetId: string; snapshot: CachedRetailSnapshot | null }> {
    const settings = this.sheetConfig
      ? await this.sheetConfig.getSettings()
      : null;
    const spreadsheetId =
      settings?.sheets.retailWarehouse.spreadsheetId ??
      this.configService.getOrThrow<AppConfig>('app').spreadsheets.retailId;
    const summaryRange =
      settings?.sheets.retailWarehouse.summaryRange ?? RETAIL_SUMMARY_RANGE;
    const historyRange =
      settings?.sheets.retailWarehouse.historyRange ?? RETAIL_HISTORY_RANGE;

    if (!spreadsheetId) {
      throw new ServiceUnavailableException(
        'SPREADSHEET_RETAIL_ID is not configured',
      );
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

    return { spreadsheetId, snapshot };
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
