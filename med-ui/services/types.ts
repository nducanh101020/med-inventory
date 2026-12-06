export type ScreenPermission =
  | { status: 'granted'; spreadsheetId: string }
  | {
      status: 'denied';
      spreadsheetId: string;
      reason: 'FORBIDDEN' | 'NOT_FOUND' | 'NOT_CONFIGURED';
    };

export interface AuthUserProfile {
  sub: string;
  email: string;
  name?: string;
}

export interface ScreenPermissionMatrix {
  tenders: ScreenPermission;
  retailWarehouse: ScreenPermission;
  mainWarehouse: ScreenPermission;
}

export interface AuthMeResponse {
  user: AuthUserProfile;
  permissions: ScreenPermissionMatrix;
}

export interface TenderContract {
  stt: number;
  tenderName: string;
  partTitle: string;
  partCode: string;
  planDecision: string;
  plannedValueVnd: number | null;
  awardDecision: string;
  hospitalAwardDecision: string;
  negotiationRef: string;
  supplier: string;
  taxId: string;
  contractNumber: string;
  signedDate: string | null;
  liquidatedDate: string | null;
  contractValueVnd: number | null;
  acceptedValueVnd: number | null;
  liquidatedValueVnd: number | null;
  remainingValueVnd: number | null;
  valueInWords: string;
}

export interface TenderItem {
  supplier: string;
  partCode: string;
  code: string;
  contractNumber: string;
  unit: string;
  requestingDepartments: string;
  description: string;
  unitPriceVnd: number | null;
  awardedQty: number | null;
  extraOptionQty: number | null;
  calledQty: number | null;
  executedQty: number | null;
  remainingQty: number | null;
  executedPercent: number | null;
  exhaustionAlertQty: null;
  exhaustionAlertStatus: 'UNLINKED';
}

export interface TenderKpis {
  totalPackages: number;
  totalContractValueVnd: number;
  totalItems: number;
  parts: string[];
  suppliers: string[];
}

export type TendersResponse =
  | {
      status: 'OK';
      contracts: TenderContract[];
      items: TenderItem[];
      kpis: TenderKpis;
      meta: {
        spreadsheetId: string;
        cachedAt: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      screen: 'tenders';
      message: string;
    };

export type ExpiryAlertStatus =
  | 'NONE_LONG_TERM'
  | 'EXPIRED'
  | 'CRITICAL_3M'
  | 'WARNING_6M'
  | 'OK';

export type MainStockStatus = 'OUT_OF_STOCK' | 'LOW_STOCK' | 'OK';

export interface MainHistoryFilter {
  from?: string;
  to?: string;
  department?: string;
}

export interface MainWarehouseItem {
  maVt: string;
  tenDungChung: string;
  tenThuongMai: string;
  specification: string;
  unit: string;
  openingQty: number | null;
  inboundQty: number | null;
  outboundQty: number | null;
  closingQty: number | null;
  closingValueVnd: number | null;
  contractNumber: string;
  nearestInboundExpiry: string | null;
  daysUntilExpiry: number | null;
  expiryAlertStatus: ExpiryAlertStatus;
  stockStatus: MainStockStatus;
}

export interface MainWarehouseKpis {
  totalItems: number;
  totalClosingValueVnd: number;
  expiredCount: number;
  critical3mCount: number;
  warning6mCount: number;
  outOfStockCount: number;
  lowStockCount: number;
}

export interface MainInboundReceipt {
  stt: number | null;
  date: string | null;
  rawDate: string;
  invoiceNo: string;
  voucherNo: string;
  maVt: string;
  itemName: string;
  lotNumber: string;
  expiryDate: string | null;
  rawExpiryDate: string;
  quantity: number | null;
  unitPriceVnd: number | null;
  totalValueVnd: number | null;
  unit: string;
}

export interface MainOutboundDispatch {
  stt: number | null;
  date: string | null;
  rawDate: string;
  voucherNo: string;
  maVt: string;
  itemName: string;
  category: string;
  department: string;
  unit: string;
  quantity: number | null;
  unitPriceVnd: number | null;
  totalValueVnd: number | null;
  note: string;
}

export interface MainHistoryTotals {
  inboundCount: number;
  totalInboundQty: number;
  totalInboundValueVnd: number;
  outboundCount: number;
  totalOutboundQty: number;
  totalOutboundValueVnd: number;
}

export type MainWarehouseResponse =
  | {
      status: 'OK';
      items: MainWarehouseItem[];
      kpis: MainWarehouseKpis;
      meta: {
        spreadsheetId: string;
        cachedAt: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      screen: 'main-warehouse';
      message: string;
    };

export type MainHistoryResponse =
  | {
      status: 'OK';
      maVt: string;
      item: MainWarehouseItem | null;
      inboundReceipts: MainInboundReceipt[];
      outboundDispatches: MainOutboundDispatch[];
      totals: MainHistoryTotals;
      meta: {
        spreadsheetId: string;
        cachedAt: string;
        from?: string;
        to?: string;
        department?: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      screen: 'main-warehouse';
      message: string;
    };

export type RetailNoteBadge = 'Da liễu' | 'RHM' | 'TMH' | 'Tủ trực';

export interface RetailHistoryFilter {
  from?: string;
  to?: string;
  department?: string;
}

export interface RetailStockItem {
  rowKey: string;
  idVt: string;
  name: string;
  category: string;
  unit: string;
  unitPriceVnd: number | null;
  openingQty: number | null;
  inboundQty: number | null;
  departments: Record<string, number>;
  totalReturnedQty: number | null;
  retailUsedQty: number | null;
  sheetUsageValueVnd: number | null;
  totalAmountVnd: number;
  closingQty: number | null;
  closingValueVnd: number | null;
  baselineQty: number | null;
  stt: number | null;
}

export interface RetailSummaryRow {
  totalUsageQty: number | null;
  totalUsageValueVnd: number | null;
  totalClosingValueVnd: number | null;
}

export interface RetailWarehouseKpis {
  totalItems: number;
  totalUsageQty: number;
  totalUsageValueVnd: number;
  totalClosingValueVnd: number;
  categories: string[];
  departments: string[];
  summaryRow: RetailSummaryRow | null;
}

export interface RetailHistoryEntry {
  stt: number | null;
  date: string | null;
  rawDate: string;
  voucherNo: string;
  idVt: string;
  itemName: string;
  category: string;
  department: string;
  issuedQty: number | null;
  unreturnedQty: number | null;
  unitPriceVnd: number | null;
  usageValueVnd: number | null;
  enteredBy: string;
  note: string;
  noteBadges: RetailNoteBadge[];
  maDmc: string;
  tenDanhMucDungChung: string;
}

export interface DepartmentBreakdownItem {
  department: string;
  quantity: number;
  sharePercent: number;
}

export interface RetailHistoryTotals {
  transactionCount: number;
  totalIssuedQty: number;
  totalUnreturnedQty: number;
  totalUsageValueVnd: number;
}

export type RetailWarehouseResponse =
  | {
      status: 'OK';
      items: RetailStockItem[];
      kpis: RetailWarehouseKpis;
      meta: {
        spreadsheetId: string;
        cachedAt: string;
        from?: string;
        to?: string;
        department?: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      screen: 'retail-warehouse';
      message: string;
    };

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
    defaultDepartments: string[];
    noteBadges: RetailNoteBadge[];
  };
}

export interface UpdateSheetSettingsPayload {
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

export type RetailHistoryResponse =
  | {
      status: 'OK';
      idVt: string;
      item: RetailStockItem | null;
      transactions: RetailHistoryEntry[];
      departmentBreakdown: DepartmentBreakdownItem[];
      totals: RetailHistoryTotals;
      meta: {
        spreadsheetId: string;
        cachedAt: string;
        from?: string;
        to?: string;
        department?: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      screen: 'retail-warehouse';
      message: string;
    };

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
    defaultDepartments: string[];
    noteBadges: RetailNoteBadge[];
  };
}

export interface UpdateSheetSettingsPayload {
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
