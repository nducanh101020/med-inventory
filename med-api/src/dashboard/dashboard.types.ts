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
