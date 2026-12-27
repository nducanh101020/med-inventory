import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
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
  ConfirmOrderDto,
  ConfirmOrderResponse,
  MonthlyInvoiceSourceMeta,
  MonthlyInvoicesResponse,
  TenderSourceSummary,
  TendersResponse,
  TendersScreen,
} from './tenders.types';
import type { SheetAppendCellValue } from '../sheets/sheet-feed.port';

const ORDER_CONFIRMATION_TTL_MS = 300_000;
const VN_UTC_OFFSET_MS = 7 * 3_600_000;
const ORDER_CONFIRMATION_HEADERS: SheetAppendCellValue[] = [
  'Mã phiếu',
  'Ngày giờ xác nhận',
  'Phân nhóm',
  'Phần / Gói',
  'Mã',
  'Tên danh mục',
  'Tên thương mại',
  'ĐVT',
  'SL đề xuất',
  'Đơn giá',
  'Thành tiền',
  'Nhà cung cấp',
  'Người xác nhận',
  'Ghi chú',
];

function resolveConfirmationHeaderRange(range: string): string {
  const bangIndex = range.indexOf('!');
  if (bangIndex === -1) {
    return 'A1:N1';
  }
  return `${range.slice(0, bangIndex)}!A1:N1`;
}

function formatVnDateTime(date = new Date()): string {
  return new Date(date.getTime() + VN_UTC_OFFSET_MS)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);
}

function buildDeniedConfirmationMessage(
  reason?: 'FORBIDDEN' | 'NOT_FOUND' | 'INSUFFICIENT_SCOPE',
): string {
  if (reason === 'INSUFFICIENT_SCOPE') {
    return 'Tài khoản Google chưa cấp quyền ghi Google Sheets.';
  }
  if (reason === 'NOT_FOUND') {
    return 'Không tìm thấy Google Sheet hoặc tab xác nhận gọi hàng.';
  }
  return 'Tài khoản chưa có quyền ghi vào Google Sheet xác nhận gọi hàng.';
}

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

  /**
   * Append confirmed order proposal rows to the configured confirmation Google Sheet,
   * automatically prepending the 14-column header when row 1 is empty and deduplicating
   * repeated submissions by `orderCode` per user within a 5-minute window.
   */
  async confirmOrder(
    user: AuthenticatedUser,
    dto: ConfirmOrderDto,
  ): Promise<ConfirmOrderResponse> {
    const settings = await this.sheetConfig.getSettings();
    const target = settings.sheets.orderConfirmation;
    if (!target.spreadsheetId.trim()) {
      throw new BadRequestException({
        code: 'CONFIRMATION_SHEET_NOT_CONFIGURED',
        message: 'Chưa cấu hình Google Sheet xác nhận gọi hàng trong Cài đặt.',
      });
    }

    let isFreshAppend = false;
    let nonOkResult: ConfirmOrderResponse | null = null;

    const cached =
      await this.sheetCache.getOrLoadForUser<ConfirmOrderResponse | null>(
        user.sub,
        `confirm-order:${dto.orderCode}`,
        async () => {
          isFreshAppend = true;
          const outcome = await this.executeOrderConfirmation(
            user,
            dto,
            target.spreadsheetId,
            target.range,
          );
          if (outcome.status !== 'OK') {
            nonOkResult = outcome;
            return null;
          }
          return outcome;
        },
        { ttlMs: ORDER_CONFIRMATION_TTL_MS },
      );

    if (nonOkResult) {
      return nonOkResult;
    }
    if (!cached) {
      throw new InternalServerErrorException(
        'Không thể ghi xác nhận gọi hàng.',
      );
    }
    if (!isFreshAppend) {
      return {
        ...cached,
        alreadyConfirmed: true,
      };
    }
    return cached;
  }

  private async executeOrderConfirmation(
    user: AuthenticatedUser,
    dto: ConfirmOrderDto,
    spreadsheetId: string,
    range: string,
  ): Promise<ConfirmOrderResponse> {
    if (!this.sheetFeed.appendValues) {
      throw new InternalServerErrorException(
        'Sheet feed adapter does not support appendValues.',
      );
    }

    const headerRange = resolveConfirmationHeaderRange(range);
    const headerCheck = await this.sheetFeed.fetchSheetRanges(
      user.accessToken,
      spreadsheetId,
      [headerRange],
    );
    if (headerCheck.status === 'UNAUTHENTICATED') {
      return this.tokenSessions.invalidateAndThrow(user.accessToken);
    }
    if (headerCheck.status === 'PERMISSION_DENIED') {
      return {
        status: 'PERMISSION_DENIED',
        orderCode: dto.orderCode,
        spreadsheetId,
        range,
        reason: headerCheck.reason,
        message: buildDeniedConfirmationMessage(headerCheck.reason),
      };
    }

    const existingHeader = headerCheck.ranges[headerRange]?.[0] ?? [];
    const hasHeader = existingHeader.some(
      (cell) => String(cell ?? '').trim().length > 0,
    );

    const now = new Date();
    const vnTimestamp = formatVnDateTime(now);
    const dataRows: SheetAppendCellValue[][] = dto.items.map((item) => [
      dto.orderCode,
      vnTimestamp,
      dto.category,
      item.partCode,
      item.code,
      item.description,
      item.tradeName ?? '',
      item.unit,
      item.proposedQty,
      item.unitPriceVnd,
      Math.round(item.proposedQty * item.unitPriceVnd),
      item.supplier,
      user.email,
      dto.note ?? '',
    ]);

    const rowsToAppend = hasHeader
      ? dataRows
      : [ORDER_CONFIRMATION_HEADERS, ...dataRows];

    const appendResult = await this.sheetFeed.appendValues(
      user.accessToken,
      spreadsheetId,
      range,
      rowsToAppend,
    );
    if (appendResult.status === 'UNAUTHENTICATED') {
      return this.tokenSessions.invalidateAndThrow(user.accessToken);
    }
    if (appendResult.status === 'PERMISSION_DENIED') {
      return {
        status: 'PERMISSION_DENIED',
        orderCode: dto.orderCode,
        spreadsheetId,
        range,
        reason: appendResult.reason,
        message: buildDeniedConfirmationMessage(appendResult.reason),
      };
    }

    return {
      status: 'OK',
      orderCode: dto.orderCode,
      appendedRows: dto.items.length,
      confirmedAt: now.toISOString(),
      alreadyConfirmed: false,
      spreadsheetId,
      range,
    };
  }
}
