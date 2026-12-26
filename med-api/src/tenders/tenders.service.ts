import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { TokenSessionService } from '../auth/token-session.service';
import {
  CHEMICAL_TENDERS_CONTRACTS_RANGE,
  CHEMICAL_TENDERS_INVOICE_RANGE,
  CHEMICAL_TENDERS_ITEMS_RANGE,
  TENDERS_CONTRACTS_RANGE,
  TENDERS_INVOICE_RANGE,
  TENDERS_ITEMS_RANGE,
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
import { buildChemicalTendersDataset } from './chemical-tenders.parser';
import { buildCustomTendersDataset } from './custom-tenders.parser';
import {
  buildMonthlyInvoicesSummary,
  buildTendersDataset,
} from './tenders.parser';
import type {
  MonthlyInvoiceSourceMeta,
  MonthlyInvoicesResponse,
  TenderSourceSummary,
  TendersResponse,
  TendersScreen,
} from './tenders.types';

export {
  CHEMICAL_TENDERS_CONTRACTS_RANGE,
  CHEMICAL_TENDERS_ITEMS_RANGE,
  TENDERS_CONTRACTS_RANGE,
  TENDERS_ITEMS_RANGE,
};

interface CachedInvoiceGrid {
  cachedAt: string;
  range: string;
  grid: string[][];
}

const DEFAULT_INVOICE_FALLBACKS: Record<string, readonly string[]> = {
  [TENDERS_INVOICE_RANGE]: ['Hoá đơn VT!A1:F', 'Hóa đơn VT!A1:F'],
  [CHEMICAL_TENDERS_INVOICE_RANGE]: ['Hóa đơn HC!A1:F'],
};

@Injectable()
export class TendersService {
  private readonly logger = new Logger(TendersService.name);

  constructor(
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
    private readonly sheetConfig: SheetConfigService,
  ) {}

  async getTenders(
    user: AuthenticatedUser,
    refresh = false,
  ): Promise<TendersResponse> {
    const { spreadsheetId, contractsRange, itemsRange } = (
      await this.sheetConfig.getSettings()
    ).sheets.tenders;

    return this.loadTendersModule({
      user,
      refresh,
      screen: 'tenders',
      cachePrefix: 'tenders',
      spreadsheetId,
      contractsRange,
      itemsRange,
      notConfiguredMessage:
        'Chưa cấu hình Google Sheet Thầu & Tiếp Liệu (VTTH). Vui lòng thiết lập trong /settings.',
      deniedMessage:
        'Bạn chưa được cấp quyền xem Google Sheet Thầu & Tiếp Liệu.',
      buildDataset: buildTendersDataset,
    });
  }

  async getChemicalTenders(
    user: AuthenticatedUser,
    refresh = false,
  ): Promise<TendersResponse> {
    const { spreadsheetId, contractsRange, itemsRange } = (
      await this.sheetConfig.getSettings()
    ).sheets.chemicalTenders;

    return this.loadTendersModule({
      user,
      refresh,
      screen: 'chemical-tenders',
      cachePrefix: 'chemical-tenders',
      spreadsheetId,
      contractsRange,
      itemsRange,
      notConfiguredMessage:
        'Chưa cấu hình Google Sheet Hóa chất xét nghiệm (HCXN). Vui lòng thiết lập trong /settings.',
      deniedMessage:
        'Bạn chưa được cấp quyền xem Google Sheet Hóa chất xét nghiệm (HCXN).',
      buildDataset: buildChemicalTendersDataset,
    });
  }

  async getCustomTenderSource(
    user: AuthenticatedUser,
    sourceId: string,
    refresh = false,
  ): Promise<TendersResponse> {
    const settings = await this.sheetConfig.getSettings();
    const sourceConfig = settings.sheets.tenderSources.find(
      (item) => item.id === sourceId,
    );
    if (!sourceConfig) {
      throw new NotFoundException(
        `Không tìm thấy nguồn dữ liệu gói thầu "${sourceId}".`,
      );
    }

    const sourceSummary: TenderSourceSummary = {
      id: sourceConfig.id,
      name: sourceConfig.name,
      formatPreset: sourceConfig.formatPreset,
    };

    return this.loadTendersModule({
      user,
      refresh,
      screen: 'custom-tender',
      cachePrefix: `tenders:custom:${sourceConfig.id}:${sourceConfig.formatPreset}`,
      spreadsheetId: sourceConfig.spreadsheetId,
      contractsRange: sourceConfig.contractsRange,
      itemsRange: sourceConfig.itemsRange,
      source: sourceSummary,
      notConfiguredMessage: `Chưa cấu hình Google Sheet cho nguồn "${sourceConfig.name}". Vui lòng kiểm tra trong /settings.`,
      deniedMessage: `Bạn chưa được cấp quyền xem Google Sheet "${sourceConfig.name}".`,
      buildDataset: (contractsGrid, itemsGrid) =>
        buildCustomTendersDataset(
          sourceConfig.formatPreset,
          contractsGrid,
          itemsGrid,
        ),
    });
  }

  private async loadTendersModule(options: {
    user: AuthenticatedUser;
    refresh: boolean;
    screen: TendersScreen;
    cachePrefix: string;
    spreadsheetId: string;
    contractsRange: string;
    itemsRange: string;
    source?: TenderSourceSummary;
    notConfiguredMessage: string;
    deniedMessage: string;
    buildDataset: typeof buildTendersDataset;
  }): Promise<TendersResponse> {
    if (!options.spreadsheetId) {
      return {
        status: 'NOT_CONFIGURED',
        spreadsheetId: '',
        screen: options.screen,
        ...(options.source ? { source: options.source } : {}),
        message: options.notConfiguredMessage,
      };
    }

    const cacheKey = `${options.cachePrefix}:${options.spreadsheetId}:${options.contractsRange}|${options.itemsRange}`;
    const cached = await this.sheetCache.getOrLoadForUser<
      Extract<TendersResponse, { status: 'OK' }> | null
    >(
      options.user.sub,
      cacheKey,
      async () => {
        const result = await this.sheetFeed.fetchSheetRanges(
          options.user.accessToken,
          options.spreadsheetId,
          [options.contractsRange, options.itemsRange],
        );

        if (result.status === 'UNAUTHENTICATED') {
          return this.tokenSessions.invalidateAndThrow(
            options.user.accessToken,
          );
        }

        if (result.status === 'PERMISSION_DENIED') {
          return null;
        }

        const dataset = options.buildDataset(
          result.ranges[options.contractsRange] ?? [],
          result.ranges[options.itemsRange] ?? [],
        );

        return {
          status: 'OK',
          ...dataset,
          ...(options.source ? { source: options.source } : {}),
          meta: {
            spreadsheetId: options.spreadsheetId,
            cachedAt: new Date().toISOString(),
          },
        };
      },
      { bypassCache: options.refresh },
    );

    if (cached === null) {
      return {
        status: 'PERMISSION_DENIED',
        spreadsheetId: options.spreadsheetId,
        screen: options.screen,
        ...(options.source ? { source: options.source } : {}),
        message: options.deniedMessage,
      };
    }

    return cached;
  }

  async getMonthlyInvoices(
    user: AuthenticatedUser,
    refresh = false,
  ): Promise<MonthlyInvoicesResponse> {
    const settings = await this.sheetConfig.getSettings();
    const vtCfg = settings.sheets.tenders;
    const hcCfg = settings.sheets.chemicalTenders;

    const [vtResult, hcResult] = await Promise.all([
      this.loadInvoiceGrid({
        user,
        refresh,
        cachePrefix: 'tenders:invoices:vt',
        spreadsheetId: vtCfg.spreadsheetId,
        range: vtCfg.invoiceRange || TENDERS_INVOICE_RANGE,
        notConfiguredMessage:
          'Chưa cấu hình Google Sheet Thầu VTTH (Hoá đơn VT).',
        deniedMessage:
          'Bạn chưa được cấp quyền xem sheet Hoá đơn VT.',
      }),
      this.loadInvoiceGrid({
        user,
        refresh,
        cachePrefix: 'tenders:invoices:hc',
        spreadsheetId: hcCfg.spreadsheetId,
        range: hcCfg.invoiceRange || CHEMICAL_TENDERS_INVOICE_RANGE,
        notConfiguredMessage:
          'Chưa cấu hình Google Sheet Hóa chất XN (Hoá đơn HC).',
        deniedMessage:
          'Bạn chưa được cấp quyền xem sheet Hoá đơn HC.',
      }),
    ]);

    const summary = buildMonthlyInvoicesSummary(vtResult.grid, hcResult.grid);
    const cachedAt =
      vtResult.cachedAt || hcResult.cachedAt || new Date().toISOString();

    return {
      status: 'OK',
      months: summary.months,
      totals: summary.totals,
      sources: {
        vt: vtResult.meta,
        hc: hcResult.meta,
      },
      meta: { cachedAt },
    };
  }

  private async loadInvoiceGrid(options: {
    user: AuthenticatedUser;
    refresh: boolean;
    cachePrefix: string;
    spreadsheetId: string;
    range: string;
    notConfiguredMessage: string;
    deniedMessage: string;
  }): Promise<{
    grid: string[][];
    cachedAt: string | null;
    meta: MonthlyInvoiceSourceMeta;
  }> {
    if (!options.spreadsheetId) {
      return {
        grid: [],
        cachedAt: null,
        meta: {
          status: 'NOT_CONFIGURED',
          spreadsheetId: '',
          range: options.range,
          message: options.notConfiguredMessage,
        },
      };
    }

    const cacheKey = `${options.cachePrefix}:${options.spreadsheetId}:${options.range}`;
    try {
      const snapshot =
        await this.sheetCache.getOrLoadForUser<CachedInvoiceGrid | null>(
          options.user.sub,
          cacheKey,
          async () => {
            const candidateRanges = [
              options.range,
              ...(DEFAULT_INVOICE_FALLBACKS[options.range] ?? []),
            ];

            let lastError: unknown = null;
            for (const candidate of candidateRanges) {
              try {
                const res = await this.sheetFeed.fetchSheetRanges(
                  options.user.accessToken,
                  options.spreadsheetId,
                  [candidate],
                );
                if (res.status === 'UNAUTHENTICATED') {
                  return this.tokenSessions.invalidateAndThrow(
                    options.user.accessToken,
                  );
                }
                if (res.status === 'PERMISSION_DENIED') {
                  return null;
                }
                return {
                  cachedAt: new Date().toISOString(),
                  range: candidate,
                  grid: res.ranges[candidate] ?? [],
                };
              } catch (err) {
                lastError = err;
              }
            }
            throw lastError;
          },
          { bypassCache: options.refresh },
        );

      if (snapshot === null) {
        return {
          grid: [],
          cachedAt: null,
          meta: {
            status: 'PERMISSION_DENIED',
            spreadsheetId: options.spreadsheetId,
            range: options.range,
            message: options.deniedMessage,
          },
        };
      }

      return {
        grid: snapshot.grid,
        cachedAt: snapshot.cachedAt,
        meta: {
          status: 'OK',
          spreadsheetId: options.spreadsheetId,
          range: snapshot.range,
        },
      };
    } catch (err) {
      if (
        err instanceof Error &&
        err.name === 'UnauthorizedException'
      ) {
        throw err;
      }
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Cannot read invoice range "${options.range}" from "${options.spreadsheetId}": ${message}`,
      );
      return {
        grid: [],
        cachedAt: null,
        meta: {
          status: 'ERROR',
          spreadsheetId: options.spreadsheetId,
          range: options.range,
          message: `Không đọc được tab hóa đơn (${options.range}).`,
        },
      };
    }
  }
}
