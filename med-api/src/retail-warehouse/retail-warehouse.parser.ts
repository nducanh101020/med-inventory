import {
  normalizeCodeKey,
  parseVnDate,
  parseVnNumber,
  resolveHeaderIndex,
  trimText,
} from '../sheets/vn-parser';
import type {
  DepartmentBreakdownItem,
  RetailDateRange,
  RetailHistoryEntry,
  RetailHistoryFilter,
  RetailHistoryTotals,
  RetailNoteBadge,
  RetailStockItem,
  RetailSummaryRow,
  RetailWarehouseKpis,
} from './retail-warehouse.types';

export const DEFAULT_DEPARTMENT_HEADERS = [
  'Khoa Khám bệnh',
  'Khoa Nội',
  'Khoa Ngoại',
  'Khoa Gây mê hồi sức',
  'Khoa Phục hồi chức năng',
  'Khoa Sản',
  'Khoa Hồi sức chống độc',
  'Khoa Lão khoa',
  'Khoa Nhi',
  'Khoa Châm cứu',
  'Khoa Ngũ Quan',
  'Phòng khám A',
];

const BADGE_MATCHERS: Array<{ badge: RetailNoteBadge; pattern: RegExp }> = [
  { badge: 'Da liễu', pattern: /\bda\s*lieu\b/i },
  { badge: 'RHM', pattern: /\brhm\b|\brang\s*ham\s*mat\b/i },
  { badge: 'TMH', pattern: /\btmh\b|\btai\s*mui\s*hong\b/i },
  { badge: 'Tủ trực', pattern: /\btu\s*truc\b/i },
];

export const RETAIL_NOTE_BADGES: readonly RetailNoteBadge[] =
  BADGE_MATCHERS.map((entry) => entry.badge);

function foldVietnamese(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function findSummaryHeaderRowIndex(grid: string[][]): number {
  const limit = Math.min(grid.length, 15);
  for (let i = 0; i < limit; i += 1) {
    if (trimText(grid[i]?.[0]).toLowerCase() === 'id vt') {
      return i;
    }
  }
  return 5;
}

function isWithinDateRange(
  isoDate: string | null,
  range?: RetailDateRange,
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

export function extractNoteBadges(note: string): RetailNoteBadge[] {
  const trimmed = trimText(note);
  if (!trimmed) {
    return [];
  }

  const folded = foldVietnamese(trimmed);
  const badges: RetailNoteBadge[] = [];
  for (const matcher of BADGE_MATCHERS) {
    if (matcher.pattern.test(folded)) {
      badges.push(matcher.badge);
    }
  }
  return badges;
}

export function parseRetailHistoryRows(
  grid: string[][],
  range?: RetailDateRange,
): RetailHistoryEntry[] {
  if (grid.length <= 1) {
    return [];
  }

  const headers = grid[0] ?? [];
  const col = {
    stt: resolveHeaderIndex(headers, 'STT', 0),
    date: resolveHeaderIndex(headers, 'Ngày sử dụng', 1),
    voucherNo: resolveHeaderIndex(headers, 'Số phiếu', 2),
    idVt: resolveHeaderIndex(headers, 'ID VT', 3),
    itemName: resolveHeaderIndex(headers, 'Tên vật tư / hóa chất', 4),
    category: resolveHeaderIndex(headers, 'Loại vật tư', 5),
    department: resolveHeaderIndex(headers, 'Khoa phòng', 6),
    issuedQty: resolveHeaderIndex(headers, 'Số lượng sử dụng', 7),
    unreturnedQty: resolveHeaderIndex(headers, 'Số lượng xuất chưa hoàn', 8),
    unitPrice: resolveHeaderIndex(headers, 'Đơn giá', 9),
    usageValue: resolveHeaderIndex(headers, 'Giá trị sử dụng', 10),
    enteredBy: resolveHeaderIndex(headers, 'Người nhập', 11),
    note: resolveHeaderIndex(headers, 'Ghi chú', 12),
    maDmc: resolveHeaderIndex(headers, 'Ma_DMC', 13),
    tenDanhMucDungChung: resolveHeaderIndex(
      headers,
      'Ten_danhmuc_DungChung',
      14,
    ),
  };

  const entries: RetailHistoryEntry[] = [];

  for (let rowIndex = 1; rowIndex < grid.length; rowIndex += 1) {
    const row = grid[rowIndex] ?? [];
    const idVt = trimText(row[col.idVt]);
    if (!idVt) {
      continue;
    }

    const rawDate = trimText(row[col.date]);
    const parsedDate = parseVnDate(rawDate)?.isoDate ?? null;
    if (!isWithinDateRange(parsedDate, range)) {
      continue;
    }

    const note = trimText(row[col.note]);

    entries.push({
      stt: parseVnNumber(row[col.stt]),
      date: parsedDate,
      rawDate,
      voucherNo: trimText(row[col.voucherNo]),
      idVt,
      itemName: trimText(row[col.itemName]),
      category: trimText(row[col.category]) || 'Chưa phân loại',
      department: trimText(row[col.department]),
      issuedQty: parseVnNumber(row[col.issuedQty]),
      unreturnedQty: parseVnNumber(row[col.unreturnedQty]),
      unitPriceVnd: parseVnNumber(row[col.unitPrice]),
      usageValueVnd: parseVnNumber(row[col.usageValue]),
      enteredBy: trimText(row[col.enteredBy]),
      note,
      noteBadges: extractNoteBadges(note),
      maDmc: trimText(row[col.maDmc]),
      tenDanhMucDungChung: trimText(row[col.tenDanhMucDungChung]),
    });
  }

  return entries;
}

export function parseXntKholeSummary(grid: string[][]): {
  rawItems: Array<Omit<RetailStockItem, 'totalAmountVnd'>>;
  departmentNames: string[];
  summaryRow: RetailSummaryRow | null;
} {
  if (grid.length === 0) {
    return {
      rawItems: [],
      departmentNames: DEFAULT_DEPARTMENT_HEADERS,
      summaryRow: null,
    };
  }

  const headerRowIndex = findSummaryHeaderRowIndex(grid);
  const headers = grid[headerRowIndex] ?? [];

  const col = {
    idVt: resolveHeaderIndex(headers, 'ID VT', 0),
    name: resolveHeaderIndex(headers, 'Tên vật tư / hóa chất', 1),
    category: resolveHeaderIndex(headers, 'Loại vật tư', 2),
    unit: resolveHeaderIndex(headers, 'ĐVT', 3),
    unitPrice: resolveHeaderIndex(headers, 'Đơn giá', 4),
    openingQty: resolveHeaderIndex(headers, 'Tồn đầu kỳ', 5),
    inboundQty: resolveHeaderIndex(headers, 'Nhập trong kỳ', 6),
    returnedQty: resolveHeaderIndex(headers, 'Tổng hoàn trả', 19),
    retailUsedQty: resolveHeaderIndex(headers, 'Số lượng sử dụng kho lẻ', 20),
    usageValue: resolveHeaderIndex(headers, 'Giá trị sử dụng', 21),
    closingQty: resolveHeaderIndex(headers, 'Tồn cuối kỳ', 22),
    closingValue: resolveHeaderIndex(headers, 'Giá trị tồn cuối', 23),
    baselineQty: resolveHeaderIndex(headers, 'Tồn gốc KL (01/10)', 24),
    stt: resolveHeaderIndex(headers, 'STT', 25),
  };

  const deptStart = col.inboundQty + 1;
  const deptEnd = col.returnedQty;
  const parsedDepartmentCols: Array<{ name: string; index: number }> = [];
  for (let i = deptStart; i < deptEnd; i += 1) {
    const label = trimText(headers[i]);
    if (label) {
      parsedDepartmentCols.push({ name: label, index: i });
    }
  }
  const departmentCols =
    parsedDepartmentCols.length > 0
      ? parsedDepartmentCols
      : DEFAULT_DEPARTMENT_HEADERS.map((name, offset) => ({
          name,
          index: deptStart + offset,
        }));
  const effectiveDepartments = departmentCols.map((entry) => entry.name);

  const rawItems: Array<Omit<RetailStockItem, 'totalAmountVnd'>> = [];
  let summaryRow: RetailSummaryRow | null = null;

  for (
    let rowIndex = headerRowIndex + 1;
    rowIndex < grid.length;
    rowIndex += 1
  ) {
    const row = grid[rowIndex] ?? [];
    const firstCell = trimText(row[col.idVt]);
    const nameCell = trimText(row[col.name]);

    if (/tổng cộng/i.test(firstCell) || /tổng cộng/i.test(nameCell)) {
      summaryRow = {
        totalUsageQty: parseVnNumber(row[col.retailUsedQty]),
        totalUsageValueVnd: parseVnNumber(row[col.usageValue]),
        totalClosingValueVnd: parseVnNumber(row[col.closingValue]),
      };
      continue;
    }

    if (!firstCell && !nameCell) {
      continue;
    }

    const departments: Record<string, number> = {};
    for (const dept of departmentCols) {
      departments[dept.name] = parseVnNumber(row[dept.index]) ?? 0;
    }

    const normalizedId = normalizeCodeKey(firstCell);
    rawItems.push({
      rowKey: `${normalizedId || 'ROW'}#${rowIndex}`,
      idVt: firstCell,
      name: nameCell,
      category: trimText(row[col.category]) || 'Chưa phân loại',
      unit: trimText(row[col.unit]),
      unitPriceVnd: parseVnNumber(row[col.unitPrice]),
      openingQty: parseVnNumber(row[col.openingQty]),
      inboundQty: parseVnNumber(row[col.inboundQty]),
      departments,
      totalReturnedQty: parseVnNumber(row[col.returnedQty]),
      retailUsedQty: parseVnNumber(row[col.retailUsedQty]),
      sheetUsageValueVnd: parseVnNumber(row[col.usageValue]),
      closingQty: parseVnNumber(row[col.closingQty]),
      closingValueVnd: parseVnNumber(row[col.closingValue]),
      baselineQty: parseVnNumber(row[col.baselineQty]),
      stt: parseVnNumber(row[col.stt]),
    });
  }

  return {
    rawItems,
    departmentNames: effectiveDepartments,
    summaryRow,
  };
}

function buildStockItemsWithAmounts(
  rawItems: Array<Omit<RetailStockItem, 'totalAmountVnd'>>,
  historyRows: RetailHistoryEntry[],
): {
  items: RetailStockItem[];
  categories: string[];
  computedUsageQty: number;
  computedClosingValueVnd: number;
  totalHistoryUsageValueVnd: number;
} {
  const amountByIdVt = new Map<string, number>();
  let totalHistoryUsageValueVnd = 0;

  for (const entry of historyRows) {
    const value = entry.usageValueVnd ?? 0;
    totalHistoryUsageValueVnd += value;
    const key = normalizeCodeKey(entry.idVt);
    amountByIdVt.set(key, (amountByIdVt.get(key) ?? 0) + value);
  }

  const categorySet = new Set<string>();
  let computedUsageQty = 0;
  let computedClosingValueVnd = 0;

  const items: RetailStockItem[] = rawItems.map((item) => {
    categorySet.add(item.category);
    computedUsageQty += item.retailUsedQty ?? 0;
    computedClosingValueVnd += item.closingValueVnd ?? 0;

    return {
      ...item,
      totalAmountVnd: amountByIdVt.get(normalizeCodeKey(item.idVt)) ?? 0,
    };
  });

  return {
    items,
    categories: Array.from(categorySet).sort((a, b) => a.localeCompare(b, 'vi')),
    computedUsageQty,
    computedClosingValueVnd,
    totalHistoryUsageValueVnd,
  };
}

export function buildRetailWarehouseDataset(
  summaryGrid: string[][],
  historyGrid: string[][],
  range?: RetailDateRange,
): {
  items: RetailStockItem[];
  kpis: RetailWarehouseKpis;
} {
  const { rawItems, departmentNames, summaryRow } =
    parseXntKholeSummary(summaryGrid);
  const historyRows = parseRetailHistoryRows(historyGrid, range);
  const assembled = buildStockItemsWithAmounts(rawItems, historyRows);

  return {
    items: assembled.items,
    kpis: {
      totalItems: assembled.items.length,
      totalUsageQty: summaryRow?.totalUsageQty ?? assembled.computedUsageQty,
      totalUsageValueVnd: assembled.totalHistoryUsageValueVnd,
      totalClosingValueVnd:
        summaryRow?.totalClosingValueVnd ?? assembled.computedClosingValueVnd,
      categories: assembled.categories,
      departments: departmentNames,
      summaryRow,
    },
  };
}

export function buildRetailHistory(
  summaryGrid: string[][],
  historyGrid: string[][],
  idVt: string,
  filters?: RetailHistoryFilter,
): {
  item: RetailStockItem | null;
  transactions: RetailHistoryEntry[];
  departmentBreakdown: DepartmentBreakdownItem[];
  totals: RetailHistoryTotals;
} {
  const targetKey = normalizeCodeKey(idVt);
  const { rawItems, departmentNames } = parseXntKholeSummary(summaryGrid);
  const historyRows = parseRetailHistoryRows(historyGrid, filters);

  const matchingEntries = historyRows.filter(
    (entry) => normalizeCodeKey(entry.idVt) === targetKey,
  );
  const matchedRawItem =
    rawItems.find((item) => normalizeCodeKey(item.idVt) === targetKey) ?? null;

  let matchedItemTotalVnd = 0;
  for (const entry of matchingEntries) {
    matchedItemTotalVnd += entry.usageValueVnd ?? 0;
  }
  const matchedItem: RetailStockItem | null = matchedRawItem
    ? { ...matchedRawItem, totalAmountVnd: matchedItemTotalVnd }
    : null;

  const deptFilter = trimText(filters?.department).toLowerCase();
  const transactions = deptFilter
    ? matchingEntries.filter(
        (entry) => entry.department.toLowerCase() === deptFilter,
      )
    : matchingEntries;

  const totals: RetailHistoryTotals = {
    transactionCount: transactions.length,
    totalIssuedQty: 0,
    totalUnreturnedQty: 0,
    totalUsageValueVnd: 0,
  };

  for (const entry of transactions) {
    totals.totalIssuedQty += entry.issuedQty ?? 0;
    totals.totalUnreturnedQty += entry.unreturnedQty ?? 0;
    totals.totalUsageValueVnd += entry.usageValueVnd ?? 0;
  }

  const deptEntries = matchedItem
    ? Object.entries(matchedItem.departments)
    : departmentNames.map((dept) => [dept, 0] as const);

  const totalDeptQty = deptEntries.reduce((sum, [, qty]) => sum + qty, 0);
  const departmentBreakdown: DepartmentBreakdownItem[] = deptEntries.map(
    ([department, quantity]) => ({
      department,
      quantity,
      sharePercent:
        totalDeptQty > 0
          ? Math.round((quantity / totalDeptQty) * 10000) / 100
          : 0,
    }),
  );

  return {
    item: matchedItem,
    transactions,
    departmentBreakdown,
    totals,
  };
}
