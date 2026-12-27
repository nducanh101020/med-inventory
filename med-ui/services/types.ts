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
  chemicalTenders?: ScreenPermission;
  retailWarehouse: ScreenPermission;
  mainWarehouse: ScreenPermission;
}

export type TenderSourceFormatPreset = 'vtth' | 'hcxn';

export interface AuthTenderSourcePermission {
  id: string;
  name: string;
  formatPreset: TenderSourceFormatPreset;
  spreadsheetId: string;
  pinnedToSidebar: boolean;
  permission: ScreenPermission;
}

export interface AuthMeResponse {
  user: AuthUserProfile;
  permissions: ScreenPermissionMatrix;
  tenderSources?: AuthTenderSourcePermission[];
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
  tradeName?: string;
  unitPriceVnd: number | null;
  awardedQty: number | null;
  extraOptionQty: number | null;
  calledQty: number | null;
  executedQty: number | null;
  remainingQty: number | null;
  executedPercent: number | null;
}

export interface TenderKpis {
  totalPackages: number;
  totalContractValueVnd: number;
  totalItems: number;
  parts: string[];
  suppliers: string[];
}

export interface TenderSourceSummary {
  id: string;
  name: string;
  formatPreset: TenderSourceFormatPreset;
}

export type TendersScreen = 'tenders' | 'chemical-tenders' | 'custom-tender';

export type TenderOrderConfirmationCategory = 'VTTH' | 'HCXN';

export interface ConfirmOrderItemPayload {
  partCode: string;
  code: string;
  description: string;
  tradeName?: string;
  unit: string;
  proposedQty: number;
  unitPriceVnd: number;
  remainingQty?: number | null;
  supplier: string;
}

export interface ConfirmOrderPayload {
  category: TenderOrderConfirmationCategory;
  orderCode: string;
  note?: string;
  items: ConfirmOrderItemPayload[];
}

export interface ConfirmOrderResponse {
  status: 'OK' | 'PERMISSION_DENIED';
  orderCode: string;
  appendedRows?: number;
  confirmedAt?: string;
  alreadyConfirmed?: boolean;
  spreadsheetId: string;
  range: string;
  reason?: 'FORBIDDEN' | 'NOT_FOUND' | 'INSUFFICIENT_SCOPE';
  message?: string;
}

export type TendersResponse =
  | {
      status: 'OK';
      contracts: TenderContract[];
      items: TenderItem[];
      kpis: TenderKpis;
      source?: TenderSourceSummary;
      meta: {
        spreadsheetId: string;
        cachedAt: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      screen: TendersScreen;
      source?: TenderSourceSummary;
      message: string;
    }
  | {
      status: 'NOT_CONFIGURED';
      spreadsheetId: string;
      screen: TendersScreen;
      source?: TenderSourceSummary;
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
  /**
   * "Loại vật tư" lấy từ tab `DM_VatTu` của file kho chính.
   * Chuỗi rỗng khi mã không có trong danh mục (UI hiển thị `-`).
   */
  category: string;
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
    }
  | {
      status: 'NOT_CONFIGURED';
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
    }
  | {
      status: 'NOT_CONFIGURED';
      spreadsheetId: string;
      screen: 'main-warehouse';
      message: string;
    };

export interface MainDepartmentUsageItem {
  department: string;
  supplyValueVnd: number;
  instrumentValueVnd: number;
  chemicalValueVnd: number;
  totalValueVnd: number;
}

export interface MainDepartmentUsageTotals {
  supplyValueVnd: number;
  instrumentValueVnd: number;
  chemicalValueVnd: number;
  totalValueVnd: number;
}

export type MainDepartmentUsageResponse =
  | {
      status: 'OK';
      items: MainDepartmentUsageItem[];
      totals: MainDepartmentUsageTotals;
      meta: {
        spreadsheetId: string;
        range: string;
        cachedAt: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED' | 'NOT_CONFIGURED' | 'ERROR';
      spreadsheetId: string;
      screen: 'main-warehouse';
      message: string;
    };

export interface MainMonthlyDepartmentSummaryRow {
  department: string;
  distinctItemCount: number;
  dispatchCount: number;
  totalQty: number;
  totalValueVnd: number;
  sharePercent: number;
}

export interface MainMonthlyDepartmentDetailRow {
  department: string;
  maVt: string;
  itemName: string;
  unit: string;
  category: string;
  totalQty: number;
  totalValueVnd: number;
}

export type MainMonthlyDepartmentReportResponse =
  | {
      status: 'OK';
      availableMonths: string[];
      selectedMonth: string;
      summaryRows: MainMonthlyDepartmentSummaryRow[];
      detailRows: MainMonthlyDepartmentDetailRow[];
      meta: {
        spreadsheetId: string;
        cachedAt: string;
      };
    }
  | {
      status: 'PERMISSION_DENIED' | 'NOT_CONFIGURED';
      spreadsheetId: string;
      screen: 'main-warehouse';
      message: string;
    };

export type InvoiceSourceStatus =
  | 'OK'
  | 'NOT_CONFIGURED'
  | 'PERMISSION_DENIED'
  | 'ERROR';

export interface MonthlyInvoicePoint {
  month: string;
  vtAmountVnd: number;
  hcAmountVnd: number;
  vtCount: number;
  hcCount: number;
  totalAmountVnd: number;
}

export interface MonthlyInvoiceSourceMeta {
  status: InvoiceSourceStatus;
  spreadsheetId: string;
  range: string;
  message?: string;
}

export interface MonthlyInvoicesResponse {
  status: 'OK';
  months: MonthlyInvoicePoint[];
  totals: {
    vtAmountVnd: number;
    hcAmountVnd: number;
    totalAmountVnd: number;
  };
  sources: {
    vt: MonthlyInvoiceSourceMeta;
    hc: MonthlyInvoiceSourceMeta;
  };
  meta: {
    cachedAt: string;
  };
}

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
    }
  | {
      status: 'NOT_CONFIGURED';
      spreadsheetId: string;
      screen: 'retail-warehouse';
      message: string;
    };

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
    }
  | {
      status: 'NOT_CONFIGURED';
      spreadsheetId: string;
      screen: 'retail-warehouse';
      message: string;
    };

export interface SheetSettingsModuleInfo {
  spreadsheetId: string;
  url: string;
}

export interface TenderSourceSettingsInfo extends SheetSettingsModuleInfo {
  id: string;
  name: string;
  formatPreset: TenderSourceFormatPreset;
  contractsRange: string;
  itemsRange: string;
  pinnedToSidebar: boolean;
}

export interface UpdateTenderSourcePayload {
  id: string;
  name: string;
  formatPreset: TenderSourceFormatPreset;
  spreadsheetLinkOrId: string;
  contractsRange: string;
  itemsRange: string;
  pinnedToSidebar?: boolean;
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
      /**
       * Range của tab danh mục `DM_VatTu` (cột `K` = `Loại vật tư`).
       * Tuỳ chọn: cấu hình đã lưu từ trước khi có ô này vẫn đọc được,
       * UI tự dùng range mặc định khi API chưa trả về.
       */
      catalogRange?: string;
      departmentUsageSpreadsheetId?: string;
      departmentUsageUrl?: string;
      departmentUsageRange?: string;
    };
    tenders: SheetSettingsModuleInfo & {
      contractsRange: string;
      itemsRange: string;
      invoiceRange?: string;
    };
    chemicalTenders?: SheetSettingsModuleInfo & {
      contractsRange: string;
      itemsRange: string;
      invoiceRange?: string;
    };
    orderConfirmation?: SheetSettingsModuleInfo & {
      range: string;
    };
    tenderSources?: TenderSourceSettingsInfo[];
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
      catalogRange: string;
      departmentUsageSpreadsheetLinkOrId?: string;
      departmentUsageRange?: string;
    };
    tenders: {
      spreadsheetLinkOrId: string;
      contractsRange: string;
      itemsRange: string;
      invoiceRange?: string;
    };
    chemicalTenders?: {
      spreadsheetLinkOrId: string;
      contractsRange: string;
      itemsRange: string;
      invoiceRange?: string;
    };
    orderConfirmation?: {
      spreadsheetLinkOrId: string;
      range: string;
    };
    tenderSources?: UpdateTenderSourcePayload[];
  };
}

export type HospitalMovementBucketKey =
  | 'ACTIVE_WITH_STOCK'
  | 'ACTIVE_ZERO_STOCK'
  | 'DORMANT_WITH_STOCK'
  | 'INACTIVE_ZERO_ALL';

export interface HospitalReportTotals {
  periodFrom: string | null;
  periodTo: string | null;
  totalItems: number;
  openMainVnd: number;
  openRetailVnd: number;
  openTotalVnd: number;
  inboundVnd: number;
  internalTransferVnd: number;
  outboundMainVnd: number;
  outboundRetailVnd: number;
  totalUsageVnd: number;
  closeMainVnd: number;
  closeRetailVnd: number;
  closeTotalVnd: number;
  balanceAnomalyCount: number;
}

export interface HospitalReportCategorySummary {
  category: string;
  itemCount: number;
  activeCount: number;
  dormantCount: number;
  dormantValueVnd: number;
  openingValueVnd: number;
  inboundValueVnd: number;
  outboundMainValueVnd: number;
  outboundRetailValueVnd: number;
  totalUsageValueVnd: number;
  closingMainValueVnd: number;
  closingRetailValueVnd: number;
  closingValueVnd: number;
  usageSharePercent: number;
  closingSharePercent: number;
}

export interface HospitalReportItemRank {
  idVt: string;
  name: string;
  category: string;
  unit: string;
  usageValueVnd: number;
  mainUsageValueVnd: number;
  retailUsageValueVnd: number;
  closingValueVnd: number;
  closingRetailValueVnd: number;
  usageSharePercent: number;
  closingSharePercent: number;
}

export interface HospitalMovementBucket {
  key: HospitalMovementBucketKey;
  label: string;
  itemCount: number;
  itemSharePercent: number;
  usageValueVnd: number;
  usageSharePercent: number;
  closingValueVnd: number;
  closingSharePercent: number;
}

export type HospitalReportSection =
  | {
      status: 'OK';
      totals: HospitalReportTotals;
      categories: HospitalReportCategorySummary[];
      topUsageItems: HospitalReportItemRank[];
      topRetailUsageItems: HospitalReportItemRank[];
      topClosingStockItems: HospitalReportItemRank[];
      movementBuckets: HospitalMovementBucket[];
    }
  | {
      status: 'PERMISSION_DENIED' | 'NOT_CONFIGURED' | 'EMPTY';
      message: string;
    };

export interface DepartmentUsageRow {
  department: string;
  mainUsageValueVnd: number;
  retailUsageValueVnd: number;
  totalUsageValueVnd: number;
  transactionCount: number;
}

export interface DailyUsageTrendPoint {
  date: string;
  mainUsageValueVnd: number;
  retailUsageValueVnd: number;
  totalUsageValueVnd: number;
}

export type CrossSourceStatus = 'OK' | 'PERMISSION_DENIED' | 'NOT_CONFIGURED';

export interface CrossDepartmentUsageSummary {
  departments: DepartmentUsageRow[];
  dailyTrend: DailyUsageTrendPoint[];
  totalMainUsageVnd: number;
  totalRetailUsageVnd: number;
  totalUsageVnd: number;
  mainSourceStatus: CrossSourceStatus;
  retailSourceStatus: CrossSourceStatus;
}

export interface MonthlyDepartmentPoint {
  month: string;
  usageValueVnd: number;
  catalogCount: number;
}

export interface MonthlyDepartmentSeries {
  department: string;
  totalUsageValueVnd: number;
  totalCatalogCount: number;
  points: MonthlyDepartmentPoint[];
}

export interface MonthlyDepartmentUsageSummary {
  months: string[];
  departments: MonthlyDepartmentSeries[];
  totalUsageVnd: number;
  totalCatalogCount: number;
  mainSourceStatus: CrossSourceStatus;
}

export interface DashboardOverviewResponse {
  status: 'OK';
  hospitalReport: HospitalReportSection;
  crossDepartmentUsage: CrossDepartmentUsageSummary;
  monthlyDepartmentUsage: MonthlyDepartmentUsageSummary;
  meta: {
    cachedAt: string;
    retailSpreadsheetId: string;
    mainSpreadsheetId: string;
    from?: string;
    to?: string;
  };
}
