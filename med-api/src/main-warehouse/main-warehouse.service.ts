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
} from './main-warehouse.parser';
import type {
  MainHistoryFilter,
  MainHistoryResponse,
  MainWarehouseResponse,
} from './main-warehouse.types';

export { MAIN_INBOUND_RANGE, MAIN_OUTBOUND_RANGE, MAIN_SUMMARY_RANGE };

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
    @Optional()
    @Inject(SheetConfigService)
    private readonly sheetConfig?: SheetConfigService,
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
    summaryDate: string | undefined;
    snapshot: CachedMainSnapshot | null;
  }> {
    const settings = this.sheetConfig
      ? await this.sheetConfig.getSettings()
      : null;
    const spreadsheetId =
      settings?.sheets.mainWarehouse.spreadsheetId ??
      this.configService.getOrThrow<AppConfig>('app').spreadsheets.mainId;
    const summaryRange =
      settings?.sheets.mainWarehouse.summaryRange ?? MAIN_SUMMARY_RANGE;
    const inboundRange =
      settings?.sheets.mainWarehouse.inboundRange ?? MAIN_INBOUND_RANGE;
    const outboundRange =
      settings?.sheets.mainWarehouse.outboundRange ?? MAIN_OUTBOUND_RANGE;
    const summaryDate = settings?.summaryDate;

    if (!spreadsheetId) {
      throw new ServiceUnavailableException(
        'SPREADSHEET_MAIN_ID is not configured',
      );
    }

    const cacheKey = `main:${spreadsheetId}:${summaryRange}|${inboundRange}|${outboundRange}`;
    const snapshot = await this.sheetCache.getOrLoadForUser<
      CachedMainSnapshot | null
    >(
      user.sub,
      cacheKey,
      async () => {
        const result = await this.sheetFeed.fetchSheetRanges(
          user.accessToken,
          spreadsheetId,
          [summaryRange, inboundRange, outboundRange],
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
        };
      },
      { bypassCache: refresh },
    );

    return { spreadsheetId, summaryDate, snapshot };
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
