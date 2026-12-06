import type { RetailNoteBadge } from '../retail-warehouse/retail-warehouse.types';

export interface StoredSheetConfig {
  summaryDate: string;
  updatedAt: string;
  sheets: {
    retailWarehouse: {
      spreadsheetId: string;
      summaryRange: string;
      historyRange: string;
    };
    mainWarehouse: {
      spreadsheetId: string;
      summaryRange: string;
      inboundRange: string;
      outboundRange: string;
    };
    tenders: {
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
    };
    mainWarehouse: SheetSettingsModuleInfo & {
      summaryRange: string;
      inboundRange: string;
      outboundRange: string;
    };
    tenders: SheetSettingsModuleInfo & {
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

export interface UpdateSheetSettingsInput {
  summaryDate: string;
  sheets: {
    retailWarehouse: {
      spreadsheetLinkOrId: string;
      summaryRange: string;
      historyRange: string;
    };
    mainWarehouse: {
      spreadsheetLinkOrId: string;
      summaryRange: string;
      inboundRange: string;
      outboundRange: string;
    };
    tenders: {
      spreadsheetLinkOrId: string;
      contractsRange: string;
      itemsRange: string;
    };
  };
}
