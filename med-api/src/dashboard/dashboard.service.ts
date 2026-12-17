import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { TokenSessionService } from '../auth/token-session.service';
import type { RetailDateRange } from '../retail-warehouse/retail-warehouse.types';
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
  buildCrossDepartmentUsage,
  parseHospitalReportGrid,
} from './dashboard.parser';
import type {
  CrossSourceStatus,
  DashboardOverviewResponse,
  HospitalReportSection,
} from './dashboard.types';

export interface DashboardOverviewOptions extends RetailDateRange {
  refresh?: boolean;
}

interface CachedDashboardRetailSnapshot {
  cachedAt: string;
  hospitalReportGrid: string[][];
  retailHistoryGrid: string[][];
}

interface CachedDashboardMainSnapshot {
  cachedAt: string;
  outboundGrid: string[][];
}

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
    private readonly sheetConfig: SheetConfigService,
  ) {}

  async getOverview(
    user: AuthenticatedUser,
    options: DashboardOverviewOptions = {},
  ): Promise<DashboardOverviewResponse> {
    const refresh = options.refresh ?? false;
    const settings = await this.sheetConfig.getSettings();
    const {
      spreadsheetId: retailSpreadsheetId,
      historyRange: retailHistoryRange,
      hospitalReportRange,
    } = settings.sheets.retailWarehouse;
    const { spreadsheetId: mainSpreadsheetId, outboundRange } =
      settings.sheets.mainWarehouse;

    const [retailResult, mainResult] = await Promise.all([
      this.loadRetailSnapshot(
        user,
        retailSpreadsheetId,
        hospitalReportRange,
        retailHistoryRange,
        refresh,
      ),
      this.loadMainSnapshot(user, mainSpreadsheetId, outboundRange, refresh),
    ]);

    const hospitalReport = this.resolveHospitalReport(retailResult);
    const range: RetailDateRange = { from: options.from, to: options.to };
    const crossDepartmentUsage = buildCrossDepartmentUsage(
      retailResult.snapshot?.retailHistoryGrid ?? [],
      mainResult.snapshot?.outboundGrid ?? [],
      {
        range,
        retailSourceStatus: retailResult.status,
        mainSourceStatus: mainResult.status,
      },
    );

    const cachedAt =
      retailResult.snapshot?.cachedAt ??
      mainResult.snapshot?.cachedAt ??
      new Date().toISOString();

    return {
      status: 'OK',
      hospitalReport,
      crossDepartmentUsage,
      meta: {
        cachedAt,
        retailSpreadsheetId,
        mainSpreadsheetId,
        ...(range.from ? { from: range.from } : {}),
        ...(range.to ? { to: range.to } : {}),
      },
    };
  }

  private resolveHospitalReport(retailResult: {
    status: CrossSourceStatus;
    snapshot: CachedDashboardRetailSnapshot | null;
  }): HospitalReportSection {
    if (retailResult.status === 'NOT_CONFIGURED') {
      return {
        status: 'NOT_CONFIGURED',
        message: 'Chưa cấu hình Google Sheet Kho Lẻ (SPREADSHEET_RETAIL_ID).',
      };
    }
    if (retailResult.status === 'PERMISSION_DENIED' || !retailResult.snapshot) {
      return {
        status: 'PERMISSION_DENIED',
        message:
          'Bạn không có quyền truy cập file Kho lẻ (BAO_CAO_TOAN_VIEN) trên Google Sheets.',
      };
    }
    return parseHospitalReportGrid(retailResult.snapshot.hospitalReportGrid);
  }

  private async loadRetailSnapshot(
    user: AuthenticatedUser,
    spreadsheetId: string,
    hospitalReportRange: string,
    historyRange: string,
    refresh: boolean,
  ): Promise<{
    status: CrossSourceStatus;
    snapshot: CachedDashboardRetailSnapshot | null;
  }> {
    if (!spreadsheetId) {
      return { status: 'NOT_CONFIGURED', snapshot: null };
    }

    const cacheKey = `dashboard:retail:${spreadsheetId}:${hospitalReportRange}|${historyRange}`;
    const snapshot = await this.sheetCache.getOrLoadForUser<
      CachedDashboardRetailSnapshot | null
    >(
      user.sub,
      cacheKey,
      async () => {
        const result = await this.sheetFeed.fetchSheetRanges(
          user.accessToken,
          spreadsheetId,
          [hospitalReportRange, historyRange],
        );

        if (result.status === 'UNAUTHENTICATED') {
          return this.tokenSessions.invalidateAndThrow(user.accessToken);
        }

        if (result.status === 'PERMISSION_DENIED') {
          return null;
        }

        return {
          cachedAt: new Date().toISOString(),
          hospitalReportGrid: result.ranges[hospitalReportRange] ?? [],
          retailHistoryGrid: result.ranges[historyRange] ?? [],
        };
      },
      { bypassCache: refresh },
    );

    if (snapshot === null) {
      return { status: 'PERMISSION_DENIED', snapshot: null };
    }
    return { status: 'OK', snapshot };
  }

  private async loadMainSnapshot(
    user: AuthenticatedUser,
    spreadsheetId: string,
    outboundRange: string,
    refresh: boolean,
  ): Promise<{
    status: CrossSourceStatus;
    snapshot: CachedDashboardMainSnapshot | null;
  }> {
    if (!spreadsheetId) {
      return { status: 'NOT_CONFIGURED', snapshot: null };
    }

    const cacheKey = `dashboard:main:${spreadsheetId}:${outboundRange}`;
    try {
      const snapshot = await this.sheetCache.getOrLoadForUser<
        CachedDashboardMainSnapshot | null
      >(
        user.sub,
        cacheKey,
        async () => {
          const result = await this.sheetFeed.fetchSheetRanges(
            user.accessToken,
            spreadsheetId,
            [outboundRange],
          );

          if (result.status === 'UNAUTHENTICATED') {
            return this.tokenSessions.invalidateAndThrow(user.accessToken);
          }

          if (result.status === 'PERMISSION_DENIED') {
            return null;
          }

          return {
            cachedAt: new Date().toISOString(),
            outboundGrid: result.ranges[outboundRange] ?? [],
          };
        },
        { bypassCache: refresh },
      );

      if (snapshot === null) {
        return { status: 'PERMISSION_DENIED', snapshot: null };
      }
      return { status: 'OK', snapshot };
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'status' in error &&
        (error as { status: number }).status === 401
      ) {
        throw error;
      }
      this.logger.warn(
        `Failed loading main outbound sheet for dashboard: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return { status: 'PERMISSION_DENIED', snapshot: null };
    }
  }
}
