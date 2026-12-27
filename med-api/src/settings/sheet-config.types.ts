import type { RetailNoteBadge } from './sheet-config.constants';

export type TenderSourceFormatPreset = 'vtth' | 'hcxn';

export interface StoredTenderSourceConfig {
  id: string;
  name: string;
  formatPreset: TenderSourceFormatPreset;
  spreadsheetId: string;
  contractsRange: string;
  itemsRange: string;
  pinnedToSidebar?: boolean;
}

export interface TenderSourceSettingsInfo extends SheetSettingsModuleInfo {
  id: string;
  name: string;
  formatPreset: TenderSourceFormatPreset;
  contractsRange: string;
  itemsRange: string;
  pinnedToSidebar: boolean;
}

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
      /**
       * Optional: spreadsheet ID containing `BC_SU_DUNG_CAC_KHOA_KHO_CHINH`.
       * When omitted, falls back to `retailWarehouse.spreadsheetId`.
       */
      departmentUsageSpreadsheetId?: string;
      departmentUsageRange?: string;
    };
    tenders: {
      spreadsheetId: string;
      contractsRange: string;
      itemsRange: string;
      invoiceRange?: string;
    };
    chemicalTenders?: {
      spreadsheetId: string;
      contractsRange: string;
      itemsRange: string;
      invoiceRange?: string;
    };
    orderConfirmation?: {
      spreadsheetId: string;
      range: string;
    };
    tenderSources?: StoredTenderSourceConfig[];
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
      departmentUsageSpreadsheetId: string;
      departmentUsageUrl: string;
      departmentUsageRange: string;
    };
    tenders: SheetSettingsModuleInfo & {
      contractsRange: string;
      itemsRange: string;
      invoiceRange: string;
    };
    chemicalTenders: SheetSettingsModuleInfo & {
      contractsRange: string;
      itemsRange: string;
      invoiceRange: string;
    };
    orderConfirmation: SheetSettingsModuleInfo & {
      range: string;
    };
    tenderSources: TenderSourceSettingsInfo[];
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
