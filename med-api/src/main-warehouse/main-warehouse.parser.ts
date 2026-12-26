import {
  CRITICAL_EXPIRY_DAYS,
  DEFAULT_LOW_STOCK_THRESHOLD,
  getTodayVnIsoDate,
  WARNING_EXPIRY_DAYS,
} from '../settings/sheet-config.constants';
import {
  normalizeCodeKey,
  parseIsoOrVnDate,
  parseVnNumber,
  resolveHeaderIndex,
  trimText,
} from '../sheets/vn-parser';
import type {
  ExpiryAlertStatus,
  MainCatalogMap,
  MainCatalogParseResult,
  MainDateRange,
  MainDepartmentUsageItem,
  MainDepartmentUsageTotals,
  MainHistoryFilter,
  MainHistoryTotals,
  MainInboundReceipt,
  MainMonthlyDepartmentDetailRow,
  MainMonthlyDepartmentSummaryRow,
  MainOutboundDispatch,
  MainStockStatus,
  MainWarehouseItem,
  MainWarehouseKpis,
} from './main-warehouse.types';

const MS_PER_DAY = 86_400_000;

/** Tên tab danh mục vật tư mặc định trong spreadsheet kho chính. */
export const MAIN_CATALOG_TAB_NAME = 'DM_VatTu';

/**
 * Tên tab danh mục lấy từ range đã cấu hình: `DM_VatTu!A1:K` → `DM_VatTu`.
 *
 * Bệnh viện có thể đổi tên tab, nên cảnh báo phải nêu đúng tab đang cấu hình.
 * Range không có phần tab (`!`) hoặc rỗng → dùng tên tab mặc định.
 */
export function resolveCatalogTabName(range: string): string {
  const tabName = (range.split('!')[0] ?? '').trim();
  return tabName || MAIN_CATALOG_TAB_NAME;
}

/** Tên cột khóa (Mã VT) được chấp nhận trong tab danh mục, so khớp trim + không phân biệt hoa thường. */
const MAIN_CATALOG_KEY_HEADERS = ['Mã VT', 'ID VT', 'Mã vật tư'] as const;

/** Tên cột "Loại vật tư" được chấp nhận trong tab danh mục. */
const MAIN_CATALOG_CATEGORY_HEADERS = [
  'Loại vật tư',
  'Loại vật tư, hóa chất',
] as const;

/** Số dòng đầu được quét để tự dò dòng header (tab danh mục có dòng tiêu đề phía trên). */
const HEADER_SCAN_LIMIT = 15;

function isWithinDateRange(
  isoDate: string | null,
  range?: MainDateRange,
): boolean {
  if (!range?.from && !range?.to) {
    return true;
  }
  if (!isoDate) {
    return false;
  }
  if (range.from && isoDate < range.from) {
    return false;
  }
  if (range.to && isoDate > range.to) {
    return false;
  }
  return true;
}

function compareDatesDesc(a: string | null, b: string | null): number {
  if (a === b) {
    return 0;
  }
  if (!a) {
    return 1;
  }
  if (!b) {
    return -1;
  }
  return b.localeCompare(a);
}

function findHeaderRowIndex(grid: string[][], firstHeaderText: string): number {
  const limit = Math.min(grid.length, HEADER_SCAN_LIMIT);
  const target = firstHeaderText.toLowerCase();
  for (let i = 0; i < limit; i += 1) {
    if (trimText(grid[i]?.[0]).toLowerCase() === target) {
      return i;
    }
  }
  return 0;
}

/**
 * Tìm chỉ số cột theo danh sách tên cột được chấp nhận (trim + không phân biệt hoa thường).
 * Trả về `-1` khi không khớp — KHÔNG rơi về index mặc định, để không đọc nhầm cột khác.
 */
function findHeaderIndexByAliases(
  headers: string[],
  aliases: readonly string[],
): number {
  const normalizedAliases = aliases.map((alias) => alias.trim().toLowerCase());
  for (let i = 0; i < headers.length; i += 1) {
    if (normalizedAliases.includes(trimText(headers[i]).toLowerCase())) {
      return i;
    }
  }
  return -1;
}

/**
 * Tự dò dòng header của tab danh mục: dòng đầu tiên trong `HEADER_SCAN_LIMIT` dòng đầu có chứa
 * tên cột khóa. Trả về `-1` khi không tìm thấy.
 */
function findCatalogHeaderRowIndex(grid: string[][]): number {
  const limit = Math.min(grid.length, HEADER_SCAN_LIMIT);
  for (let i = 0; i < limit; i += 1) {
    const row = grid[i] ?? [];
    if (findHeaderIndexByAliases(row, MAIN_CATALOG_KEY_HEADERS) >= 0) {
      return i;
    }
  }
  return -1;
}

/**
 * Parse danh mục vật tư từ tab `DM_VatTu`: trả về lookup **Mã VT** (đã chuẩn hoá
 * `.trim().toUpperCase()`) → **Loại vật tư**.
 *
 * Không bao giờ ném lỗi: nếu thiếu cột bắt buộc thì trả về danh mục rỗng kèm `warning`
 * nêu rõ tên tab + tên cột không tìm thấy để caller log.
 *
 * `tabName` là tên tab đang cấu hình (mặc định `MAIN_CATALOG_TAB_NAME`) — cảnh báo
 * phải nêu đúng tab để quản trị viên biết cần sửa tab nào.
 */
export function parseMainCatalog(
  grid: string[][],
  tabName: string = MAIN_CATALOG_TAB_NAME,
): MainCatalogParseResult {
  const headerRowIndex = findCatalogHeaderRowIndex(grid);
  const headers = headerRowIndex >= 0 ? (grid[headerRowIndex] ?? []) : [];

  const keyIndex = findHeaderIndexByAliases(headers, MAIN_CATALOG_KEY_HEADERS);
  if (keyIndex < 0) {
    return {
      catalog: new Map<string, string>(),
      warning: `${tabName}: required column "Mã VT" not found (accepted: "Mã VT", "ID VT", "Mã vật tư") - material catalogue treated as empty`,
    };
  }

  const categoryIndex = findHeaderIndexByAliases(
    headers,
    MAIN_CATALOG_CATEGORY_HEADERS,
  );
  if (categoryIndex < 0) {
    return {
      catalog: new Map<string, string>(),
      warning: `${tabName}: required column "Loại vật tư" not found (accepted: "Loại vật tư", "Loại vật tư, hóa chất") - material catalogue treated as empty`,
    };
  }

  const catalog = new Map<string, string>();
  for (let i = headerRowIndex + 1; i < grid.length; i += 1) {
    const row = grid[i] ?? [];
    const key = normalizeCodeKey(row[keyIndex]);
    if (!key || catalog.has(key)) {
      // Mã rỗng bị bỏ qua; mã trùng thì giữ dòng đầu tiên.
      continue;
    }
    catalog.set(key, trimText(row[categoryIndex]));
  }

  return { catalog, warning: null };
}

function diffUtcDays(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / MS_PER_DAY);
}

function classifyExpiryAlert(
  nearestExpiry: string | null,
  closingQty: number | null,
  evaluationDate: string,
): { status: ExpiryAlertStatus; daysUntilExpiry: number | null } {
  if (!nearestExpiry) {
    return { status: 'NONE_LONG_TERM', daysUntilExpiry: null };
  }

  const daysUntilExpiry = diffUtcDays(evaluationDate, nearestExpiry);
  if (daysUntilExpiry <= 0) {
    return {
      status: (closingQty ?? 0) > 0 ? 'EXPIRED' : 'NONE_LONG_TERM',
      daysUntilExpiry,
    };
  }
  if (daysUntilExpiry <= CRITICAL_EXPIRY_DAYS) {
    return { status: 'CRITICAL_3M', daysUntilExpiry };
  }
  if (daysUntilExpiry <= WARNING_EXPIRY_DAYS) {
    return { status: 'WARNING_6M', daysUntilExpiry };
  }
  return { status: 'OK', daysUntilExpiry };
}

function classifyStockStatus(closingQty: number | null): MainStockStatus {
  const qty = closingQty ?? 0;
  if (qty <= 0) {
    return 'OUT_OF_STOCK';
  }
  if (qty <= DEFAULT_LOW_STOCK_THRESHOLD) {
    return 'LOW_STOCK';
  }
  return 'OK';
}

export function parseNhapKhoRows(grid: string[][]): MainInboundReceipt[] {
  if (grid.length <= 1) {
    return [];
  }

  const headerRowIndex = findHeaderRowIndex(grid, 'stt');
  const headers = grid[headerRowIndex] ?? [];
  const col = {
    stt: resolveHeaderIndex(headers, 'STT', 0),
    date: resolveHeaderIndex(headers, 'Ngày nhập', 1),
    invoiceNo: resolveHeaderIndex(headers, 'Số hóa đơn', 2),
    voucherNo: resolveHeaderIndex(headers, 'Số chứng từ', 3),
    maVt: resolveHeaderIndex(headers, 'ID vật tư', 4),
    itemName: resolveHeaderIndex(headers, 'Tên vật tư / hóa chất', 5),
    lotNumber: resolveHeaderIndex(headers, 'Lô date', 6),
    expiryDate: resolveHeaderIndex(headers, 'Hạn sử dụng', 7),
    quantity: resolveHeaderIndex(headers, 'Số lượng', 8),
    unitPrice: resolveHeaderIndex(headers, 'Đơn giá', 9),
    totalValue: resolveHeaderIndex(headers, 'Thành tiền', 10),
    unit: resolveHeaderIndex(headers, 'Đơn vị tính', 11),
  };

  const rows: MainInboundReceipt[] = [];
  for (let i = headerRowIndex + 1; i < grid.length; i += 1) {
    const row = grid[i] ?? [];
    const maVt = trimText(row[col.maVt]);
    if (!maVt) {
      continue;
    }

    const rawDate = trimText(row[col.date]);
    const rawExpiryDate = trimText(row[col.expiryDate]);
    const parsedExpiry = parseIsoOrVnDate(rawExpiryDate);

    rows.push({
      stt: parseVnNumber(row[col.stt]),
      date: parseIsoOrVnDate(rawDate)?.isoDate ?? null,
      rawDate,
      invoiceNo: trimText(row[col.invoiceNo]),
      voucherNo: trimText(row[col.voucherNo]),
      maVt,
      itemName: trimText(row[col.itemName]),
      lotNumber: trimText(row[col.lotNumber]),
      expiryDate:
        parsedExpiry && parsedExpiry.year < 2050 ? parsedExpiry.isoDate : null,
      rawExpiryDate,
      quantity: parseVnNumber(row[col.quantity]),
      unitPriceVnd: parseVnNumber(row[col.unitPrice]),
      totalValueVnd: parseVnNumber(row[col.totalValue]),
      unit: trimText(row[col.unit]),
    });
  }

  return rows;
}

export function buildMainWarehouseDataset(
  tongHopGrid: string[][],
  nhapKhoGrid: string[][],
  evaluationDate: string = getTodayVnIsoDate(),
  catalog?: MainCatalogMap,
): {
  items: MainWarehouseItem[];
  kpis: MainWarehouseKpis;
} {
  if (tongHopGrid.length === 0) {
    return {
      items: [],
      kpis: {
        totalItems: 0,
        totalClosingValueVnd: 0,
        expiredCount: 0,
        critical3mCount: 0,
        warning6mCount: 0,
        outOfStockCount: 0,
        lowStockCount: 0,
      },
    };
  }

  const inboundRows = parseNhapKhoRows(nhapKhoGrid);
  const earliestExpiryByMaVt = new Map<string, string>();
  for (const entry of inboundRows) {
    if (!entry.expiryDate) {
      continue;
    }
    const key = normalizeCodeKey(entry.maVt);
    const current = earliestExpiryByMaVt.get(key);
    if (!current || entry.expiryDate < current) {
      earliestExpiryByMaVt.set(key, entry.expiryDate);
    }
  }

  const headerRowIndex = findHeaderRowIndex(tongHopGrid, 'mã vt');
  const headers = tongHopGrid[headerRowIndex] ?? [];
  const col = {
    maVt: resolveHeaderIndex(headers, 'Mã VT', 0),
    tenDungChung: resolveHeaderIndex(headers, 'Tên dùng chung', 1),
    tenThuongMai: resolveHeaderIndex(headers, 'Tên thương mại', 2),
    specification: resolveHeaderIndex(headers, 'Quy cách', 3),
    unit: resolveHeaderIndex(headers, 'ĐVT', 4),
    openingQty: resolveHeaderIndex(headers, 'Tồn đầu', 5),
    inboundQty: resolveHeaderIndex(headers, 'Nhập', 6),
    outboundQty: resolveHeaderIndex(headers, 'Xuất', 7),
    closingQty: resolveHeaderIndex(headers, 'Tồn cuối', 8),
    closingValue: resolveHeaderIndex(headers, 'Giá trị tồn cuối', 9),
    contractNumber: resolveHeaderIndex(headers, 'Số hợp đồng', 10),
  };

  const items: MainWarehouseItem[] = [];
  const kpis: MainWarehouseKpis = {
    totalItems: 0,
    totalClosingValueVnd: 0,
    expiredCount: 0,
    critical3mCount: 0,
    warning6mCount: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
  };

  for (let i = headerRowIndex + 1; i < tongHopGrid.length; i += 1) {
    const row = tongHopGrid[i] ?? [];
    const maVt = trimText(row[col.maVt]);
    const tenDungChung = trimText(row[col.tenDungChung]);

    if (/tổng cộng/i.test(maVt) || /tổng cộng/i.test(tenDungChung)) {
      continue;
    }
    if (!maVt) {
      continue;
    }

    const closingQty = parseVnNumber(row[col.closingQty]);
    const closingValueVnd = parseVnNumber(row[col.closingValue]);
    const nearestInboundExpiry =
      earliestExpiryByMaVt.get(normalizeCodeKey(maVt)) ?? null;
    const expiry = classifyExpiryAlert(
      nearestInboundExpiry,
      closingQty,
      evaluationDate,
    );
    const stockStatus = classifyStockStatus(closingQty);

    items.push({
      maVt,
      tenDungChung,
      tenThuongMai: trimText(row[col.tenThuongMai]),
      specification: trimText(row[col.specification]),
      unit: trimText(row[col.unit]),
      category: catalog?.get(normalizeCodeKey(maVt)) ?? '',
      openingQty: parseVnNumber(row[col.openingQty]),
      inboundQty: parseVnNumber(row[col.inboundQty]),
      outboundQty: parseVnNumber(row[col.outboundQty]),
      closingQty,
      closingValueVnd,
      contractNumber: trimText(row[col.contractNumber]),
      nearestInboundExpiry,
      daysUntilExpiry: expiry.daysUntilExpiry,
      expiryAlertStatus: expiry.status,
      stockStatus,
    });

    kpis.totalItems += 1;
    kpis.totalClosingValueVnd += closingValueVnd ?? 0;
    if (expiry.status === 'EXPIRED') {
      kpis.expiredCount += 1;
    } else if (expiry.status === 'CRITICAL_3M') {
      kpis.critical3mCount += 1;
    } else if (expiry.status === 'WARNING_6M') {
      kpis.warning6mCount += 1;
    }
    if (stockStatus === 'OUT_OF_STOCK') {
      kpis.outOfStockCount += 1;
    } else if (stockStatus === 'LOW_STOCK') {
      kpis.lowStockCount += 1;
    }
  }

  return { items, kpis };
}

export function parseXuatKhoRows(grid: string[][]): MainOutboundDispatch[] {
  if (grid.length <= 1) {
    return [];
  }

  const headerRowIndex = findHeaderRowIndex(grid, 'stt');
  const headers = grid[headerRowIndex] ?? [];
  const col = {
    stt: resolveHeaderIndex(headers, 'STT', 0),
    date: resolveHeaderIndex(headers, 'Ngày sử dụng', 1),
    voucherNo: resolveHeaderIndex(headers, 'Số phiếu', 2),
    maVt: resolveHeaderIndex(headers, 'ID VT', 3),
    itemName: resolveHeaderIndex(headers, 'Tên vật tư / hóa chất', 4),
    category: resolveHeaderIndex(headers, 'Loại vật tư', 5),
    department: resolveHeaderIndex(headers, 'Khoa phòng', 6),
    unit: resolveHeaderIndex(headers, 'Đơn vị tính', 7),
    quantity: resolveHeaderIndex(headers, 'Số lượng sử dụng', 8),
    unitPrice: resolveHeaderIndex(headers, 'Đơn giá', 9),
    totalValue: resolveHeaderIndex(headers, 'Giá trị sử dụng', 10),
    note: resolveHeaderIndex(headers, 'Ghi chú', 11),
  };

  const rows: MainOutboundDispatch[] = [];
  for (let i = headerRowIndex + 1; i < grid.length; i += 1) {
    const row = grid[i] ?? [];
    const maVt = trimText(row[col.maVt]);
    if (!maVt) {
      continue;
    }

    const rawDate = trimText(row[col.date]);
    rows.push({
      stt: parseVnNumber(row[col.stt]),
      date: parseIsoOrVnDate(rawDate)?.isoDate ?? null,
      rawDate,
      voucherNo: trimText(row[col.voucherNo]),
      maVt,
      itemName: trimText(row[col.itemName]),
      category: trimText(row[col.category]),
      department: trimText(row[col.department]),
      unit: trimText(row[col.unit]),
      quantity: parseVnNumber(row[col.quantity]),
      unitPriceVnd: parseVnNumber(row[col.unitPrice]),
      totalValueVnd: parseVnNumber(row[col.totalValue]),
      note: trimText(row[col.note]),
    });
  }

  return rows;
}

function sumQuantityAndValue(
  entries: ReadonlyArray<{
    quantity: number | null;
    totalValueVnd: number | null;
  }>,
): { count: number; totalQty: number; totalValueVnd: number } {
  let totalQty = 0;
  let totalValueVnd = 0;
  for (const entry of entries) {
    totalQty += entry.quantity ?? 0;
    totalValueVnd += entry.totalValueVnd ?? 0;
  }
  return { count: entries.length, totalQty, totalValueVnd };
}

export function buildMainHistory(
  tongHopGrid: string[][],
  nhapKhoGrid: string[][],
  xuatKhoGrid: string[][],
  maVt: string,
  evaluationDate: string = getTodayVnIsoDate(),
  filters?: MainHistoryFilter,
  catalog?: MainCatalogMap,
): {
  item: MainWarehouseItem | null;
  inboundReceipts: MainInboundReceipt[];
  outboundDispatches: MainOutboundDispatch[];
  totals: MainHistoryTotals;
} {
  const targetKey = normalizeCodeKey(maVt);
  const { items } = buildMainWarehouseDataset(
    tongHopGrid,
    nhapKhoGrid,
    evaluationDate,
    catalog,
  );
  const matchedItem =
    items.find((entry) => normalizeCodeKey(entry.maVt) === targetKey) ?? null;

  const inboundReceipts = parseNhapKhoRows(nhapKhoGrid)
    .filter(
      (entry) =>
        normalizeCodeKey(entry.maVt) === targetKey &&
        isWithinDateRange(entry.date, filters),
    )
    .sort((a, b) => compareDatesDesc(a.date, b.date));

  const deptFilter = trimText(filters?.department).toLowerCase();
  const outboundDispatches = parseXuatKhoRows(xuatKhoGrid)
    .filter((entry) => {
      if (normalizeCodeKey(entry.maVt) !== targetKey) {
        return false;
      }
      if (!isWithinDateRange(entry.date, filters)) {
        return false;
      }
      if (deptFilter && entry.department.toLowerCase() !== deptFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => compareDatesDesc(a.date, b.date));

  const inboundSummary = sumQuantityAndValue(inboundReceipts);
  const outboundSummary = sumQuantityAndValue(outboundDispatches);

  const totals: MainHistoryTotals = {
    inboundCount: inboundSummary.count,
    totalInboundQty: inboundSummary.totalQty,
    totalInboundValueVnd: inboundSummary.totalValueVnd,
    outboundCount: outboundSummary.count,
    totalOutboundQty: outboundSummary.totalQty,
    totalOutboundValueVnd: outboundSummary.totalValueVnd,
  };

  return {
    item: matchedItem,
    inboundReceipts,
    outboundDispatches,
    totals,
  };
}

function isInternalRetailTransfer(department: string): boolean {
  const folded = trimText(department)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return /^kho\s*le\b/.test(folded);
}

/**
 * Parse bảng tổng hợp tình hình sử dụng các khoa/phòng từ vùng `AA1:AF` của
 * sheet `BC_SU_DUNG_CAC_KHOA_KHO_CHINH`. Ô `Tổng cộng` bị trống ở các dòng
 * khoa sẽ được cộng trực tiếp từ 3 nhóm Vật tư + Y dụng cụ + Hóa chất.
 */
export function parseMainDepartmentUsage(grid: string[][]): {
  items: MainDepartmentUsageItem[];
  totals: MainDepartmentUsageTotals;
} {
  if (grid.length === 0) {
    return {
      items: [],
      totals: {
        supplyValueVnd: 0,
        instrumentValueVnd: 0,
        chemicalValueVnd: 0,
        totalValueVnd: 0,
      },
    };
  }

  let headerRowIndex = -1;
  const scanLimit = Math.min(grid.length, 6);
  for (let i = 0; i < scanLimit; i += 1) {
    const row = grid[i] ?? [];
    if (row.some((cell) => /khoa\s*phòng/i.test(trimText(cell)))) {
      headerRowIndex = i;
      break;
    }
  }

  const headers = headerRowIndex >= 0 ? (grid[headerRowIndex] ?? []) : [];
  const col = {
    department: resolveHeaderIndex(headers, 'Khoa phòng', 1),
    supply: resolveHeaderIndex(headers, 'Giá trị sử dụng vật tư', 2),
    instrument: resolveHeaderIndex(headers, 'Giá trị sử dụng y dụng cụ', 3),
    chemical: resolveHeaderIndex(headers, 'Giá trị sử dụng hóa chất', 4),
    total: resolveHeaderIndex(headers, 'Tổng cộng', 5),
  };

  const items: MainDepartmentUsageItem[] = [];
  let sheetTotals: MainDepartmentUsageTotals | null = null;

  for (let i = headerRowIndex + 1; i < grid.length; i += 1) {
    const row = grid[i] ?? [];
    const department = trimText(row[col.department]);
    if (!department) {
      continue;
    }

    const supplyValueVnd = Math.round(parseVnNumber(row[col.supply]) ?? 0);
    const instrumentValueVnd = Math.round(
      parseVnNumber(row[col.instrument]) ?? 0,
    );
    const chemicalValueVnd = Math.round(
      parseVnNumber(row[col.chemical]) ?? 0,
    );
    const rawTotal = parseVnNumber(row[col.total]);
    const totalValueVnd =
      rawTotal !== null
        ? Math.round(rawTotal)
        : supplyValueVnd + instrumentValueVnd + chemicalValueVnd;

    if (/^tổng\s*cộng$/i.test(department)) {
      sheetTotals = {
        supplyValueVnd,
        instrumentValueVnd,
        chemicalValueVnd,
        totalValueVnd,
      };
      continue;
    }

    items.push({
      department,
      supplyValueVnd,
      instrumentValueVnd,
      chemicalValueVnd,
      totalValueVnd,
    });
  }

  items.sort((a, b) => b.totalValueVnd - a.totalValueVnd);

  const totals =
    sheetTotals ??
    items.reduce<MainDepartmentUsageTotals>(
      (acc, entry) => ({
        supplyValueVnd: acc.supplyValueVnd + entry.supplyValueVnd,
        instrumentValueVnd: acc.instrumentValueVnd + entry.instrumentValueVnd,
        chemicalValueVnd: acc.chemicalValueVnd + entry.chemicalValueVnd,
        totalValueVnd: acc.totalValueVnd + entry.totalValueVnd,
      }),
      {
        supplyValueVnd: 0,
        instrumentValueVnd: 0,
        chemicalValueVnd: 0,
        totalValueVnd: 0,
      },
    );

  return { items, totals };
}

/**
 * Tổng hợp báo cáo sử dụng các khoa/phòng theo tháng (`YYYY-MM`) từ `XuatKho`
 * cho 2 sheet Excel: Sheet 1 (tổng hợp khoa/phòng) và Sheet 2 (chi tiết mã VT
 * theo từng khoa/phòng), loại trừ các dòng luân chuyển nội bộ sang `Kho lẻ*`.
 */
export function buildMainMonthlyDepartmentReport(
  xuatKhoGrid: string[][],
  catalog?: MainCatalogMap,
  requestedMonth?: string,
): {
  availableMonths: string[];
  selectedMonth: string;
  summaryRows: MainMonthlyDepartmentSummaryRow[];
  detailRows: MainMonthlyDepartmentDetailRow[];
} {
  const rows = parseXuatKhoRows(xuatKhoGrid).filter(
    (entry) =>
      entry.date &&
      entry.department &&
      !isInternalRetailTransfer(entry.department),
  );

  const availableMonths = Array.from(
    new Set(rows.map((entry) => entry.date!.slice(0, 7))),
  ).sort((a, b) => b.localeCompare(a));

  const selectedMonth = requestedMonth || availableMonths[0] || '';
  if (!selectedMonth) {
    return {
      availableMonths,
      selectedMonth: '',
      summaryRows: [],
      detailRows: [],
    };
  }

  const monthRows = rows.filter(
    (entry) => entry.date!.slice(0, 7) === selectedMonth,
  );

  const deptAcc = new Map<
    string,
    {
      department: string;
      distinctCodes: Set<string>;
      dispatchCount: number;
      totalQty: number;
      totalValueVnd: number;
    }
  >();
  const detailAcc = new Map<string, MainMonthlyDepartmentDetailRow>();

  let grandTotalValueVnd = 0;

  for (const entry of monthRows) {
    const qty = entry.quantity ?? 0;
    const value = Math.round(entry.totalValueVnd ?? 0);
    const codeKey = normalizeCodeKey(entry.maVt);
    const deptKey = entry.department.toLowerCase();

    grandTotalValueVnd += value;

    const deptGroup = deptAcc.get(deptKey) ?? {
      department: entry.department,
      distinctCodes: new Set<string>(),
      dispatchCount: 0,
      totalQty: 0,
      totalValueVnd: 0,
    };
    deptGroup.distinctCodes.add(codeKey);
    deptGroup.dispatchCount += 1;
    deptGroup.totalQty += qty;
    deptGroup.totalValueVnd += value;
    deptAcc.set(deptKey, deptGroup);

    const detailKey = `${deptKey}::${codeKey}`;
    const resolvedCategory =
      entry.category || catalog?.get(codeKey) || '';
    const detail = detailAcc.get(detailKey);
    if (detail) {
      detail.totalQty += qty;
      detail.totalValueVnd += value;
      if (!detail.category && resolvedCategory) {
        detail.category = resolvedCategory;
      }
    } else {
      detailAcc.set(detailKey, {
        department: entry.department,
        maVt: entry.maVt,
        itemName: entry.itemName,
        unit: entry.unit,
        category: resolvedCategory,
        totalQty: qty,
        totalValueVnd: value,
      });
    }
  }

  const summaryRows: MainMonthlyDepartmentSummaryRow[] = Array.from(
    deptAcc.values(),
  )
    .map((group) => ({
      department: group.department,
      distinctItemCount: group.distinctCodes.size,
      dispatchCount: group.dispatchCount,
      totalQty: group.totalQty,
      totalValueVnd: group.totalValueVnd,
      sharePercent:
        grandTotalValueVnd > 0
          ? Math.round((group.totalValueVnd / grandTotalValueVnd) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.totalValueVnd - a.totalValueVnd);

  const detailRows = Array.from(detailAcc.values()).sort((a, b) => {
    const deptCmp = a.department.localeCompare(b.department, 'vi');
    if (deptCmp !== 0) {
      return deptCmp;
    }
    return b.totalValueVnd - a.totalValueVnd;
  });

  return {
    availableMonths,
    selectedMonth,
    summaryRows,
    detailRows,
  };
}
