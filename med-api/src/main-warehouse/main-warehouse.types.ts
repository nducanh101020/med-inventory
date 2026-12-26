export type ExpiryAlertStatus =
  | 'NONE_LONG_TERM'
  | 'EXPIRED'
  | 'CRITICAL_3M'
  | 'WARNING_6M'
  | 'OK';

export type MainStockStatus = 'OUT_OF_STOCK' | 'LOW_STOCK' | 'OK';

export interface MainDateRange {
  from?: string;
  to?: string;
}

export interface MainHistoryFilter extends MainDateRange {
  department?: string;
}

export interface MainWarehouseItem {
  maVt: string;
  tenDungChung: string;
  tenThuongMai: string;
  specification: string;
  unit: string;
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

/**
 * Danh mục "Loại vật tư" đọc từ tab `DM_VatTu`: khoá là **Mã VT** đã chuẩn hoá
 * (`.trim().toUpperCase()`), giá trị là "Loại vật tư" (chuỗi rỗng khi ô trống).
 */
export type MainCatalogMap = ReadonlyMap<string, string>;

/**
 * Kết quả parse danh mục `DM_VatTu`. `warning` là `null` khi đọc được; nếu không tìm thấy
 * cột bắt buộc thì `catalog` rỗng và `warning` nêu rõ tab + tên cột bị thiếu để caller log.
 */
export interface MainCatalogParseResult {
  catalog: MainCatalogMap;
  warning: string | null;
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
