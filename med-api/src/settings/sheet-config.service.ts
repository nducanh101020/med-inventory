import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Cache } from 'cache-manager';
import type { AppConfig } from '../config';
import {
  CHEMICAL_TENDERS_CONTRACTS_RANGE,
  CHEMICAL_TENDERS_INVOICE_RANGE,
  CHEMICAL_TENDERS_ITEMS_RANGE,
  CRITICAL_EXPIRY_DAYS,
  DEFAULT_DEPARTMENT_HEADERS,
  DEFAULT_LOW_STOCK_THRESHOLD,
  getTodayVnIsoDate,
  MAIN_CATALOG_RANGE,
  MAIN_DEPT_USAGE_RANGE,
  MAIN_INBOUND_RANGE,
  MAIN_OUTBOUND_RANGE,
  MAIN_SUMMARY_RANGE,
  ORDER_CONFIRMATION_RANGE,
  RETAIL_HISTORY_RANGE,
  RETAIL_HOSPITAL_REPORT_RANGE,
  RETAIL_NOTE_BADGES,
  RETAIL_SUMMARY_RANGE,
  TENDERS_CONTRACTS_RANGE,
  TENDERS_INVOICE_RANGE,
  TENDERS_ITEMS_RANGE,
  WARNING_EXPIRY_DAYS,
} from './sheet-config.constants';
import { SHEET_CONFIG_PORT, type SheetConfigPort } from './sheet-config.port';
import {
  buildSpreadsheetUrl,
  getTenderSourceDefaultRanges,
  type ValidatedUpdateSheetSettings,
} from './sheet-config.schema';
import type {
  SheetSettingsResponse,
  StoredSheetConfig,
} from './sheet-config.types';

export const CONFIG_CACHE_KEY = 'config:sheets:v1';

@Injectable()
export class SheetConfigService {
  constructor(
    @Inject(SHEET_CONFIG_PORT)
    private readonly configStore: SheetConfigPort,
    @Inject(CACHE_MANAGER)
    private readonly cache: Cache,
    private readonly configService: ConfigService,
  ) {}

  async getSettings(): Promise<SheetSettingsResponse> {
    const appCfg = this.configService.getOrThrow<AppConfig>('app');
    const stored = await this.loadStoredWithCache(appCfg.cacheTtlMs);
    return this.buildResponse(stored, appCfg);
  }

  async updateSettings(
    input: ValidatedUpdateSheetSettings,
  ): Promise<SheetSettingsResponse> {
    const appCfg = this.configService.getOrThrow<AppConfig>('app');
    const nextStored: StoredSheetConfig = {
      summaryDate: input.summaryDate,
      updatedAt: new Date().toISOString(),
      sheets: {
        retailWarehouse: {
          spreadsheetId: input.sheets.retailWarehouse.spreadsheetLinkOrId,
          summaryRange: input.sheets.retailWarehouse.summaryRange,
          historyRange: input.sheets.retailWarehouse.historyRange,
          ...(input.sheets.retailWarehouse.hospitalReportRange
            ? {
                hospitalReportRange:
                  input.sheets.retailWarehouse.hospitalReportRange,
              }
            : {}),
        },
        mainWarehouse: {
          spreadsheetId: input.sheets.mainWarehouse.spreadsheetLinkOrId,
          summaryRange: input.sheets.mainWarehouse.summaryRange,
          inboundRange: input.sheets.mainWarehouse.inboundRange,
          outboundRange: input.sheets.mainWarehouse.outboundRange,
          catalogRange: input.sheets.mainWarehouse.catalogRange,
          ...(input.sheets.mainWarehouse.departmentUsageSpreadsheetLinkOrId
            ? {
                departmentUsageSpreadsheetId:
                  input.sheets.mainWarehouse.departmentUsageSpreadsheetLinkOrId,
              }
            : {}),
          ...(input.sheets.mainWarehouse.departmentUsageRange
            ? {
                departmentUsageRange:
                  input.sheets.mainWarehouse.departmentUsageRange,
              }
            : {}),
        },
        tenders: {
          spreadsheetId: input.sheets.tenders.spreadsheetLinkOrId,
          contractsRange: input.sheets.tenders.contractsRange,
          itemsRange: input.sheets.tenders.itemsRange,
          ...(input.sheets.tenders.invoiceRange
            ? { invoiceRange: input.sheets.tenders.invoiceRange }
            : {}),
        },
        ...(input.sheets.chemicalTenders
          ? {
              chemicalTenders: {
                spreadsheetId:
                  input.sheets.chemicalTenders.spreadsheetLinkOrId,
                contractsRange: input.sheets.chemicalTenders.contractsRange,
                itemsRange: input.sheets.chemicalTenders.itemsRange,
                ...(input.sheets.chemicalTenders.invoiceRange
                  ? { invoiceRange: input.sheets.chemicalTenders.invoiceRange }
                  : {}),
              },
            }
          : {}),
        ...(input.sheets.orderConfirmation
          ? {
              orderConfirmation: {
                spreadsheetId:
                  input.sheets.orderConfirmation.spreadsheetLinkOrId,
                range: input.sheets.orderConfirmation.range,
              },
            }
          : {}),
        tenderSources: input.sheets.tenderSources.map((src) => ({
          id: src.id,
          name: src.name,
          formatPreset: src.formatPreset,
          spreadsheetId: src.spreadsheetLinkOrId,
          contractsRange: src.contractsRange,
          itemsRange: src.itemsRange,
          pinnedToSidebar: src.pinnedToSidebar,
        })),
      },
    };

    await this.configStore.write(nextStored);
    await this.cache.del(CONFIG_CACHE_KEY);
    return this.buildResponse(nextStored, appCfg);
  }

  async resetSettings(): Promise<SheetSettingsResponse> {
    const appCfg = this.configService.getOrThrow<AppConfig>('app');
    await this.configStore.clear();
    await this.cache.del(CONFIG_CACHE_KEY);
    return this.buildResponse(null, appCfg);
  }

  private async loadStoredWithCache(
    ttlMs: number,
  ): Promise<StoredSheetConfig | null> {
    const cached = await this.cache.get<StoredSheetConfig | null>(
      CONFIG_CACHE_KEY,
    );
    if (cached !== undefined) {
      return cached;
    }

    const stored = await this.configStore.read();
    await this.cache.set(CONFIG_CACHE_KEY, stored, ttlMs);
    return stored;
  }

  private buildResponse(
    stored: StoredSheetConfig | null,
    appCfg: AppConfig,
  ): SheetSettingsResponse {
    const retailId =
      stored?.sheets.retailWarehouse.spreadsheetId ??
      appCfg.spreadsheets.retailId;
    const mainId =
      stored?.sheets.mainWarehouse.spreadsheetId ?? appCfg.spreadsheets.mainId;
    const tendersId =
      stored?.sheets.tenders.spreadsheetId ?? appCfg.spreadsheets.tendersId;
    const chemicalTendersId =
      stored?.sheets.chemicalTenders?.spreadsheetId ??
      appCfg.spreadsheets.chemicalTendersId;

    const mainDeptUsageId =
      stored?.sheets.mainWarehouse.departmentUsageSpreadsheetId || retailId;
    const orderConfirmationId =
      stored?.sheets.orderConfirmation?.spreadsheetId ?? '';

    return {
      source: stored ? 'kv' : 'env-default',
      updatedAt: stored?.updatedAt ?? null,
      summaryDate: stored?.summaryDate ?? getTodayVnIsoDate(),
      sheets: {
        retailWarehouse: {
          spreadsheetId: retailId,
          url: buildSpreadsheetUrl(retailId),
          summaryRange:
            stored?.sheets.retailWarehouse.summaryRange || RETAIL_SUMMARY_RANGE,
          historyRange:
            stored?.sheets.retailWarehouse.historyRange || RETAIL_HISTORY_RANGE,
          hospitalReportRange:
            stored?.sheets.retailWarehouse.hospitalReportRange ||
            RETAIL_HOSPITAL_REPORT_RANGE,
        },
        mainWarehouse: {
          spreadsheetId: mainId,
          url: buildSpreadsheetUrl(mainId),
          summaryRange:
            stored?.sheets.mainWarehouse.summaryRange || MAIN_SUMMARY_RANGE,
          inboundRange:
            stored?.sheets.mainWarehouse.inboundRange || MAIN_INBOUND_RANGE,
          outboundRange:
            stored?.sheets.mainWarehouse.outboundRange || MAIN_OUTBOUND_RANGE,
          catalogRange:
            stored?.sheets.mainWarehouse.catalogRange || MAIN_CATALOG_RANGE,
          departmentUsageSpreadsheetId: mainDeptUsageId,
          departmentUsageUrl: buildSpreadsheetUrl(mainDeptUsageId),
          departmentUsageRange:
            stored?.sheets.mainWarehouse.departmentUsageRange ||
            MAIN_DEPT_USAGE_RANGE,
        },
        tenders: {
          spreadsheetId: tendersId,
          url: buildSpreadsheetUrl(tendersId),
          contractsRange:
            stored?.sheets.tenders.contractsRange || TENDERS_CONTRACTS_RANGE,
          itemsRange: stored?.sheets.tenders.itemsRange || TENDERS_ITEMS_RANGE,
          invoiceRange:
            stored?.sheets.tenders.invoiceRange || TENDERS_INVOICE_RANGE,
        },
        chemicalTenders: {
          spreadsheetId: chemicalTendersId,
          url: buildSpreadsheetUrl(chemicalTendersId),
          contractsRange:
            stored?.sheets.chemicalTenders?.contractsRange ||
            CHEMICAL_TENDERS_CONTRACTS_RANGE,
          itemsRange:
            stored?.sheets.chemicalTenders?.itemsRange ||
            CHEMICAL_TENDERS_ITEMS_RANGE,
          invoiceRange:
            stored?.sheets.chemicalTenders?.invoiceRange ||
            CHEMICAL_TENDERS_INVOICE_RANGE,
        },
        orderConfirmation: {
          spreadsheetId: orderConfirmationId,
          url: buildSpreadsheetUrl(orderConfirmationId),
          range:
            stored?.sheets.orderConfirmation?.range || ORDER_CONFIRMATION_RANGE,
        },
        tenderSources: (stored?.sheets.tenderSources ?? []).map((src) => {
          const defaults = getTenderSourceDefaultRanges(src.formatPreset);
          const mainDeptUsageId =
      stored?.sheets.mainWarehouse.departmentUsageSpreadsheetId || retailId;
    const orderConfirmationId =
      stored?.sheets.orderConfirmation?.spreadsheetId ?? '';

    return {
            id: src.id,
            name: src.name,
            formatPreset: src.formatPreset,
            spreadsheetId: src.spreadsheetId,
            url: buildSpreadsheetUrl(src.spreadsheetId),
            contractsRange: src.contractsRange || defaults.contractsRange,
            itemsRange: src.itemsRange || defaults.itemsRange,
            pinnedToSidebar: Boolean(src.pinnedToSidebar),
          };
        }),
      },
      constants: {
        lowStockThreshold: DEFAULT_LOW_STOCK_THRESHOLD,
        criticalExpiryDays: CRITICAL_EXPIRY_DAYS,
        warningExpiryDays: WARNING_EXPIRY_DAYS,
        cacheTtlMs: appCfg.cacheTtlMs,
        defaultDepartments: DEFAULT_DEPARTMENT_HEADERS,
        noteBadges: RETAIL_NOTE_BADGES,
      },
    };
  }
}
