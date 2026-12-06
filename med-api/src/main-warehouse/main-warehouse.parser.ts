import {
  normalizeCodeKey,
  parseIsoOrVnDate,
  parseVnNumber,
  resolveHeaderIndex,
  trimText,
} from '../sheets/vn-parser';
import type {
  ExpiryAlertStatus,
  MainDateRange,
  MainHistoryFilter,
  MainHistoryTotals,
  MainInboundReceipt,
  MainOutboundDispatch,
  MainStockStatus,
  MainWarehouseItem,
  MainWarehouseKpis,
} from './main-warehouse.types';

export const DEFAULT_LOW_STOCK_THRESHOLD = 10;
export const CRITICAL_EXPIRY_DAYS = 90;
export const WARNING_EXPIRY_DAYS = 180;
const MS_PER_DAY = 86_400_000;
const VN_UTC_OFFSET_MS = 7 * 3_600_000;

export function getTodayVnIsoDate(): string {
  return new Date(Date.now() + VN_UTC_OFFSET_MS).toISOString().slice(0, 10);
}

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
  const limit = Math.min(grid.length, 15);
  const target = firstHeaderText.toLowerCase();
  for (let i = 0; i < limit; i += 1) {
    if (trimText(grid[i]?.[0]).toLowerCase() === target) {
      return i;
    }
  }
  return 0;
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
