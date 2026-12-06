import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Cache } from 'cache-manager';
import type { AppConfig } from '../config';
import {
  CRITICAL_EXPIRY_DAYS,
  DEFAULT_LOW_STOCK_THRESHOLD,
  getTodayVnIsoDate,
  WARNING_EXPIRY_DAYS,
} from '../main-warehouse/main-warehouse.parser';
import {
  MAIN_INBOUND_RANGE,
  MAIN_OUTBOUND_RANGE,
  MAIN_SUMMARY_RANGE,
  RETAIL_HISTORY_RANGE,
  RETAIL_SUMMARY_RANGE,
  TENDERS_CONTRACTS_RANGE,
  TENDERS_ITEMS_RANGE,
} from './sheet-config.constants';
import {
  DEFAULT_DEPARTMENT_HEADERS,
  RETAIL_NOTE_BADGES,
} from '../retail-warehouse/retail-warehouse.parser';
import { buildSpreadsheetUrl, normalizeSheetRange, parseSpreadsheetInput } from './sheet-config.schema';
import { SHEET_CONFIG_PORT, type SheetConfigPort } from './sheet-config.port';
import type {
  SheetSettingsResponse,
  StoredSheetConfig,
  UpdateSheetSettingsInput,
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
    input: UpdateSheetSettingsInput,
  ): Promise<SheetSettingsResponse> {
    const appCfg = this.configService.getOrThrow<AppConfig>('app');
    const nextStored: StoredSheetConfig = {
      summaryDate: input.summaryDate.trim(),
      updatedAt: new Date().toISOString(),
      sheets: {
        retailWarehouse: {
          spreadsheetId: parseSpreadsheetInput(
            input.sheets.retailWarehouse.spreadsheetLinkOrId,
          ),
          summaryRange: normalizeSheetRange(
            input.sheets.retailWarehouse.summaryRange,
          ),
          historyRange: normalizeSheetRange(
            input.sheets.retailWarehouse.historyRange,
          ),
        },
        mainWarehouse: {
          spreadsheetId: parseSpreadsheetInput(
            input.sheets.mainWarehouse.spreadsheetLinkOrId,
          ),
          summaryRange: normalizeSheetRange(
            input.sheets.mainWarehouse.summaryRange,
          ),
          inboundRange: normalizeSheetRange(
            input.sheets.mainWarehouse.inboundRange,
          ),
          outboundRange: normalizeSheetRange(
            input.sheets.mainWarehouse.outboundRange,
          ),
        },
        tenders: {
          spreadsheetId: parseSpreadsheetInput(
            input.sheets.tenders.spreadsheetLinkOrId,
          ),
          contractsRange: normalizeSheetRange(
            input.sheets.tenders.contractsRange,
          ),
          itemsRange: normalizeSheetRange(input.sheets.tenders.itemsRange),
        },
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
    const retailId = stored?.sheets.retailWarehouse.spreadsheetId ?? appCfg.spreadsheets.retailId;
    const mainId = stored?.sheets.mainWarehouse.spreadsheetId ?? appCfg.spreadsheets.mainId;
    const tendersId = stored?.sheets.tenders.spreadsheetId ?? appCfg.spreadsheets.tendersId;

    return {
      source: stored ? 'kv' : 'env-default',
      updatedAt: stored?.updatedAt ?? null,
      summaryDate: stored?.summaryDate ?? getTodayVnIsoDate(),
      sheets: {
        retailWarehouse: {
          spreadsheetId: retailId,
          url: buildSpreadsheetUrl(retailId),
          summaryRange:
            stored?.sheets.retailWarehouse.summaryRange ?? RETAIL_SUMMARY_RANGE,
          historyRange:
            stored?.sheets.retailWarehouse.historyRange ?? RETAIL_HISTORY_RANGE,
        },
        mainWarehouse: {
          spreadsheetId: mainId,
          url: buildSpreadsheetUrl(mainId),
          summaryRange:
            stored?.sheets.mainWarehouse.summaryRange ?? MAIN_SUMMARY_RANGE,
          inboundRange:
            stored?.sheets.mainWarehouse.inboundRange ?? MAIN_INBOUND_RANGE,
          outboundRange:
            stored?.sheets.mainWarehouse.outboundRange ?? MAIN_OUTBOUND_RANGE,
        },
        tenders: {
          spreadsheetId: tendersId,
          url: buildSpreadsheetUrl(tendersId),
          contractsRange:
            stored?.sheets.tenders.contractsRange ?? TENDERS_CONTRACTS_RANGE,
          itemsRange:
            stored?.sheets.tenders.itemsRange ?? TENDERS_ITEMS_RANGE,
        },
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
