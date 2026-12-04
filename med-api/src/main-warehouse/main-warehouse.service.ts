import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { TokenSessionService } from '../auth/token-session.service';
import type { AppConfig } from '../config';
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
} from './main-warehouse.parser';
import type {
  MainHistoryFilter,
  MainHistoryResponse,
  MainWarehouseResponse,
} from './main-warehouse.types';

export const MAIN_SUMMARY_RANGE = 'TongHop!A1:K';
export const MAIN_INBOUND_RANGE = 'NhapKho!A1:L';
export const MAIN_OUTBOUND_RANGE = 'XuatKho!A1:L';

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
}

@Injectable()
export class MainWarehouseService {
  constructor(
    private readonly configService: ConfigService,
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
  ) {}

  async getMainWarehouse(
    user: AuthenticatedUser,
    options: MainWarehouseOptions = {},
  ): Promise<MainWarehouseResponse> {
    const { spreadsheetId, snapshot } = await this.loadRawSnapshot(
      user,
      options.refresh ?? false,
    );

    if (snapshot === null) {
      return this.buildPermissionDenied(spreadsheetId);
    }

    const dataset = buildMainWarehouseDataset(
      snapshot.tongHopGrid,
      snapshot.nhapKhoGrid,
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
    const { spreadsheetId, snapshot } = await this.loadRawSnapshot(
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
      undefined,
      filter,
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
  ): Promise<{ spreadsheetId: string; snapshot: CachedMainSnapshot | null }> {
    const spreadsheetId =
      this.configService.getOrThrow<AppConfig>('app').spreadsheets.mainId;

    if (!spreadsheetId) {
      throw new ServiceUnavailableException(
        'SPREADSHEET_MAIN_ID is not configured',
      );
    }

    const cacheKey = `main:${spreadsheetId}:${MAIN_SUMMARY_RANGE}|${MAIN_INBOUND_RANGE}|${MAIN_OUTBOUND_RANGE}`;
    const snapshot = await this.sheetCache.getOrLoadForUser<
      CachedMainSnapshot | null
    >(
      user.sub,
      cacheKey,
      async () => {
        const result = await this.sheetFeed.fetchSheetRanges(
          user.accessToken,
          spreadsheetId,
          [MAIN_SUMMARY_RANGE, MAIN_INBOUND_RANGE, MAIN_OUTBOUND_RANGE],
        );

        if (result.status === 'UNAUTHENTICATED') {
          return this.tokenSessions.invalidateAndThrow(user.accessToken);
        }

        if (result.status === 'PERMISSION_DENIED') {
          return null;
        }

        return {
          cachedAt: new Date().toISOString(),
          tongHopGrid: result.ranges[MAIN_SUMMARY_RANGE] ?? [],
          nhapKhoGrid: result.ranges[MAIN_INBOUND_RANGE] ?? [],
          xuatKhoGrid: result.ranges[MAIN_OUTBOUND_RANGE] ?? [],
        };
      },
      { bypassCache: refresh },
    );

    return { spreadsheetId, snapshot };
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
