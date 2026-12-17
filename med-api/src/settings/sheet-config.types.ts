import type { RetailNoteBadge } from './sheet-config.constants';

export interface StoredSheetConfig {
  summaryDate: string;
  updatedAt: string;
  sheets: {
    retailWarehouse: {
      spreadsheetId: string;
      summaryRange: string;
      historyRange: string;
      hospitalReportRange?: string;
    };
    mainWarehouse: {
      spreadsheetId: string;
      summaryRange: string;
      inboundRange: string;
      outboundRange: string;
      /**
       * Optional: configs saved before the DM_VatTu slot existed have no value
       * here. The service falls back to the `MAIN_CATALOG_RANGE` constant.
       */
      catalogRange?: string;
    };
    tenders: {
      spreadsheetId: string;
      contractsRange: string;
      itemsRange: string;
    };
    chemicalTenders?: {
      spreadsheetId: string;
      contractsRange: string;
      itemsRange: string;
    };
  };
}

export interface SheetSettingsModuleInfo {
  spreadsheetId: string;
  url: string;
}

export interface SheetSettingsResponse {
  source: 'kv' | 'env-default';
  updatedAt: string | null;
  summaryDate: string;
  sheets: {
    retailWarehouse: SheetSettingsModuleInfo & {
      summaryRange: string;
      historyRange: string;
      hospitalReportRange: string;
    };
    mainWarehouse: SheetSettingsModuleInfo & {
      summaryRange: string;
      inboundRange: string;
      outboundRange: string;
      /** Always resolved: the stored value, or the `MAIN_CATALOG_RANGE` default. */
      catalogRange: string;
    };
    tenders: SheetSettingsModuleInfo & {
      contractsRange: string;
      itemsRange: string;
    };
    chemicalTenders: SheetSettingsModuleInfo & {
      contractsRange: string;
      itemsRange: string;
    };
  };
  constants: {
    lowStockThreshold: number;
    criticalExpiryDays: number;
    warningExpiryDays: number;
    cacheTtlMs: number;
    defaultDepartments: readonly string[];
    noteBadges: readonly RetailNoteBadge[];
  };
}
