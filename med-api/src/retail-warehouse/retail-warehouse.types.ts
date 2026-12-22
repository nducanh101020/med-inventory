import type { RetailNoteBadge } from '../settings/sheet-config.constants';

export type { RetailNoteBadge };

export interface RetailDateRange {
  from?: string;
  to?: string;
}

export interface RetailHistoryFilter extends RetailDateRange {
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
