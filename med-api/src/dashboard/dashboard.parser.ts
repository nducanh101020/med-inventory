import { parseXuatKhoRows } from '../main-warehouse/main-warehouse.parser';
import type { MainOutboundDispatch } from '../main-warehouse/main-warehouse.types';
import { parseRetailHistoryRows } from '../retail-warehouse/retail-warehouse.parser';
import type { RetailDateRange } from '../retail-warehouse/retail-warehouse.types';
import {
  normalizeCodeKey,
  parseIsoOrVnDate,
  parseVnNumber,
  resolveHeaderIndex,
  trimText,
} from '../sheets/vn-parser';
import type {
  CrossDepartmentUsageSummary,
  CrossSourceStatus,
  DailyUsageTrendPoint,
  DepartmentUsageRow,
  HospitalMovementBucket,
  HospitalMovementBucketKey,
  HospitalReportCategorySummary,
  HospitalReportItemRank,
  HospitalReportSection,
  HospitalReportTotals,
  MonthlyDepartmentSeries,
  MonthlyDepartmentUsageSummary,
} from './dashboard.types';

interface ParsedHospitalItem {
  idVt: string;
  name: string;
  category: string;
  unit: string;
  openMainVnd: number;
  openRetailVnd: number;
  inboundVnd: number;
  internalTransferVnd: number;
  outboundMainVnd: number;
  outboundRetailVnd: number;
  totalUsageVnd: number;
  closeRetailVnd: number;
  closeMainVnd: number;
  closeTotalVnd: number;
}

const BUCKET_LABELS: Record<HospitalMovementBucketKey, string> = {
  ACTIVE_WITH_STOCK: 'Đang luân chuyển có tồn',
  ACTIVE_ZERO_STOCK: 'Đang dùng nhưng đã hết tồn (= 0)',
  DORMANT_WITH_STOCK: 'Tồn đóng băng (tồn > 0, không dùng)',
  INACTIVE_ZERO_ALL: 'Không phát sinh (= 0 toàn bộ)',
};

const CANONICAL_DEPARTMENT_ALIASES: Array<[RegExp, string]> = [
  [/^san$/i, 'Khoa Sản'],
  [/^nhi$/i, 'Khoa Nhi'],
  [/^lao khoa$/i, 'Khoa Lão khoa'],
  [/^cham cuu$/i, 'Khoa Châm cứu'],
  [/^ngu quan$/i, 'Khoa Ngũ Quan'],
  [/^gay me hoi suc$/i, 'Khoa Gây mê hồi sức'],
  [/^hoi suc chong doc$/i, 'Khoa Hồi sức chống độc'],
  [/^phuc hoi chuc nang$/i, 'Khoa Phục hồi chức năng'],
  [/^phong kham a$/i, 'Khoa Phòng khám A'],
  [/^khoa phong kham a$/i, 'Khoa Phòng khám A'],
  [/^khoa kham benh$/i, 'Khoa Khám bệnh'],
  [/^khoa noi$/i, 'Khoa Nội'],
  [/^khoa ngoai$/i, 'Khoa Ngoại'],
  [/^khoa duoc$/i, 'Khoa Dược'],
  [/^khoa xet nghiem$/i, 'Khoa Xét nghiệm'],
  [/^khoa chan doan hinh anh$/i, 'Khoa Chẩn đoán hình ảnh'],
  [/^khoa vat tu - thiet bi y te$/i, 'Khoa Vật tư - Thiết bị y tế'],
  [
    /^phong dieu duong,\s*khth,\s*dinh duong$/i,
    'Phòng điều dưỡng, KHTH, dinh dưỡng',
  ],
];

function foldVietnamese(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim();
}

function parseReportNumber(raw: unknown): number {
  const trimmed = trimText(raw);
  if (!trimmed || /^-+$/.test(trimmed)) {
    return 0;
  }
  return parseVnNumber(trimmed) ?? 0;
}

function roundPercent(part: number, total: number): number {
  if (total <= 0 || part <= 0) {
    return 0;
  }
  return Math.round((part / total) * 1000) / 10;
}

function roundVnd(value: number): number {
  return Math.round(value);
}

function findReportHeaderRowIndex(grid: string[][]): number {
  const limit = Math.min(grid.length, 15);
  for (let i = 0; i < limit; i += 1) {
    if (trimText(grid[i]?.[0]).toLowerCase() === 'id vt') {
      return i;
    }
  }
  return 4;
}

function extractReportPeriod(
  grid: string[][],
  headerRowIndex: number,
): { periodFrom: string | null; periodTo: string | null } {
  let periodFrom: string | null = null;
  let periodTo: string | null = null;

  for (let i = 0; i < headerRowIndex; i += 1) {
    const row = grid[i] ?? [];
    for (let c = 0; c < row.length - 1; c += 1) {
      const label = foldVietnamese(trimText(row[c])).toLowerCase();
      if (label.startsWith('tu ngay')) {
        periodFrom = parseIsoOrVnDate(row[c + 1])?.isoDate ?? periodFrom;
      } else if (label.startsWith('den ngay')) {
        periodTo = parseIsoOrVnDate(row[c + 1])?.isoDate ?? periodTo;
      }
    }
  }

  return { periodFrom, periodTo };
}

function classifyMovementBucket(
  item: ParsedHospitalItem,
): HospitalMovementBucketKey {
  const openAll = item.openMainVnd + item.openRetailVnd;
  if (item.totalUsageVnd > 0) {
    return item.closeTotalVnd > 0 ? 'ACTIVE_WITH_STOCK' : 'ACTIVE_ZERO_STOCK';
  }
  if (item.closeTotalVnd > 0) {
    return 'DORMANT_WITH_STOCK';
  }
  return openAll === 0 && item.inboundVnd === 0
    ? 'INACTIVE_ZERO_ALL'
    : 'ACTIVE_ZERO_STOCK';
}

function toItemRank(
  item: ParsedHospitalItem,
  totalUsageVnd: number,
  totalClosingVnd: number,
): HospitalReportItemRank {
  return {
    idVt: item.idVt,
    name: item.name,
    category: item.category,
    unit: item.unit,
    usageValueVnd: roundVnd(item.totalUsageVnd),
    mainUsageValueVnd: roundVnd(item.outboundMainVnd),
    retailUsageValueVnd: roundVnd(item.outboundRetailVnd),
    closingValueVnd: roundVnd(item.closeTotalVnd),
    closingRetailValueVnd: roundVnd(item.closeRetailVnd),
    usageSharePercent: roundPercent(item.totalUsageVnd, totalUsageVnd),
    closingSharePercent: roundPercent(item.closeTotalVnd, totalClosingVnd),
  };
}

/**
 * Parses `BAO_CAO_TOAN_VIEN` into structured KPI totals, category comparisons,
 * Pareto top items, and movement-health buckets for the Overview Dashboard.
 */
export function parseHospitalReportGrid(
  grid: string[][],
): HospitalReportSection {
  if (grid.length === 0) {
    return {
      status: 'EMPTY',
      message: 'Sheet BAO_CAO_TOAN_VIEN chưa có dữ liệu.',
    };
  }

  const headerRowIndex = findReportHeaderRowIndex(grid);
  const headers = grid[headerRowIndex] ?? [];
  const { periodFrom, periodTo } = extractReportPeriod(grid, headerRowIndex);

  const col = {
    idVt: resolveHeaderIndex(headers, 'ID VT', 0),
    name: resolveHeaderIndex(headers, 'Tên vật tư / hóa chất', 1),
    category: resolveHeaderIndex(headers, 'Loại vật tư', 2),
    unit: resolveHeaderIndex(headers, 'ĐVT', 3),
    openMainQty: resolveHeaderIndex(headers, 'Tồn đầu kỳ kho chính', 5),
    openMainVnd: resolveHeaderIndex(headers, 'Giá trị tồn đầu kho chính', 6),
    openRetailQty: resolveHeaderIndex(headers, 'Tồn đầu kỳ kho lẻ', 7),
    openRetailVnd: resolveHeaderIndex(headers, 'Giá trị tồn đầu kho lẻ', 8),
    inboundQty: resolveHeaderIndex(headers, 'Nhập từ công ty', 9),
    inboundVnd: resolveHeaderIndex(headers, 'Giá trị nhập công ty', 10),
    transferQty: resolveHeaderIndex(headers, 'Kho chính xuất Kho lẻ Tây Y', 11),
    transferVnd: resolveHeaderIndex(headers, 'Giá trị KC xuất Kho lẻ', 12),
    outMainQty: resolveHeaderIndex(headers, 'Xuất các Khoa phòng kho chính', 13),
    outMainVnd: resolveHeaderIndex(headers, 'Giá trị xuất KP kho chính', 14),
    outRetailQty: resolveHeaderIndex(headers, 'Xuất các Khoa phòng kho lẻ', 15),
    outRetailVnd: resolveHeaderIndex(headers, 'Giá trị xuất KP kho lẻ', 16),
    closeRetailQty: resolveHeaderIndex(headers, 'Tồn cuối kỳ kho lẻ', 17),
    closeRetailVnd: resolveHeaderIndex(headers, 'Giá trị tồn cuối kho lẻ', 18),
    closeMainQty: resolveHeaderIndex(headers, 'Tồn cuối kỳ kho chính', 19),
    closeMainVnd: resolveHeaderIndex(headers, 'Giá trị tồn cuối kho chính', 20),
    closeTotalVnd: resolveHeaderIndex(headers, 'Giá trị tồn toàn viện', 22),
  };

  const items: ParsedHospitalItem[] = [];
  let balanceAnomalyCount = 0;

  for (let i = headerRowIndex + 1; i < grid.length; i += 1) {
    const row = grid[i] ?? [];
    const idVt = trimText(row[col.idVt]);
    const name = trimText(row[col.name]);
    if (!idVt && !name) {
      continue;
    }
    if (foldVietnamese(idVt).toUpperCase().startsWith('TONG CONG')) {
      continue;
    }

    const openMainQty = parseReportNumber(row[col.openMainQty]);
    const openRetailQty = parseReportNumber(row[col.openRetailQty]);
    const inboundQty = parseReportNumber(row[col.inboundQty]);
    const transferQty = parseReportNumber(row[col.transferQty]);
    const outMainQty = parseReportNumber(row[col.outMainQty]);
    const outRetailQty = parseReportNumber(row[col.outRetailQty]);
    const closeRetailQty = parseReportNumber(row[col.closeRetailQty]);
    const closeMainQty = parseReportNumber(row[col.closeMainQty]);

    const expectedMainQty = openMainQty + inboundQty - transferQty - outMainQty;
    const expectedRetailQty = openRetailQty + transferQty - outRetailQty;
    if (
      Math.abs(expectedMainQty - closeMainQty) > 0.01 ||
      Math.abs(expectedRetailQty - closeRetailQty) > 0.01
    ) {
      balanceAnomalyCount += 1;
    }

    const openMainVnd = parseReportNumber(row[col.openMainVnd]);
    const openRetailVnd = parseReportNumber(row[col.openRetailVnd]);
    const inboundVnd = parseReportNumber(row[col.inboundVnd]);
    const internalTransferVnd = parseReportNumber(row[col.transferVnd]);
    const outboundMainVnd = parseReportNumber(row[col.outMainVnd]);
    const outboundRetailVnd = parseReportNumber(row[col.outRetailVnd]);
    const closeRetailVnd = parseReportNumber(row[col.closeRetailVnd]);
    const closeMainVnd = parseReportNumber(row[col.closeMainVnd]);
    const closeTotalVnd = parseReportNumber(row[col.closeTotalVnd]);

    items.push({
      idVt,
      name: name || idVt,
      category: trimText(row[col.category]) || 'Chưa phân loại',
      unit: trimText(row[col.unit]),
      openMainVnd,
      openRetailVnd,
      inboundVnd,
      internalTransferVnd,
      outboundMainVnd,
      outboundRetailVnd,
      totalUsageVnd: outboundMainVnd + outboundRetailVnd,
      closeRetailVnd,
      closeMainVnd,
      closeTotalVnd,
    });
  }

  if (items.length === 0) {
    return {
      status: 'EMPTY',
      message: 'Sheet BAO_CAO_TOAN_VIEN chưa có dòng mặt hàng hợp lệ.',
    };
  }

  const totals: HospitalReportTotals = {
    periodFrom,
    periodTo,
    totalItems: items.length,
    openMainVnd: 0,
    openRetailVnd: 0,
    openTotalVnd: 0,
    inboundVnd: 0,
    internalTransferVnd: 0,
    outboundMainVnd: 0,
    outboundRetailVnd: 0,
    totalUsageVnd: 0,
    closeMainVnd: 0,
    closeRetailVnd: 0,
    closeTotalVnd: 0,
    balanceAnomalyCount,
  };

  const categoryMap = new Map<
    string,
    {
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
    }
  >();

  const bucketMap = new Map<
    HospitalMovementBucketKey,
    { itemCount: number; usageValueVnd: number; closingValueVnd: number }
  >([
    ['ACTIVE_WITH_STOCK', { itemCount: 0, usageValueVnd: 0, closingValueVnd: 0 }],
    ['ACTIVE_ZERO_STOCK', { itemCount: 0, usageValueVnd: 0, closingValueVnd: 0 }],
    ['DORMANT_WITH_STOCK', { itemCount: 0, usageValueVnd: 0, closingValueVnd: 0 }],
    ['INACTIVE_ZERO_ALL', { itemCount: 0, usageValueVnd: 0, closingValueVnd: 0 }],
  ]);

  for (const item of items) {
    totals.openMainVnd += item.openMainVnd;
    totals.openRetailVnd += item.openRetailVnd;
    totals.inboundVnd += item.inboundVnd;
    totals.internalTransferVnd += item.internalTransferVnd;
    totals.outboundMainVnd += item.outboundMainVnd;
    totals.outboundRetailVnd += item.outboundRetailVnd;
    totals.closeMainVnd += item.closeMainVnd;
    totals.closeRetailVnd += item.closeRetailVnd;
    totals.closeTotalVnd += item.closeTotalVnd;

    let catEntry = categoryMap.get(item.category);
    if (!catEntry) {
      catEntry = {
        itemCount: 0,
        activeCount: 0,
        dormantCount: 0,
        dormantValueVnd: 0,
        openingValueVnd: 0,
        inboundValueVnd: 0,
        outboundMainValueVnd: 0,
        outboundRetailValueVnd: 0,
        totalUsageValueVnd: 0,
        closingMainValueVnd: 0,
        closingRetailValueVnd: 0,
        closingValueVnd: 0,
      };
      categoryMap.set(item.category, catEntry);
    }

    catEntry.itemCount += 1;
    if (item.totalUsageVnd > 0) {
      catEntry.activeCount += 1;
    } else if (item.closeTotalVnd > 0) {
      catEntry.dormantCount += 1;
      catEntry.dormantValueVnd += item.closeTotalVnd;
    }
    catEntry.openingValueVnd += item.openMainVnd + item.openRetailVnd;
    catEntry.inboundValueVnd += item.inboundVnd;
    catEntry.outboundMainValueVnd += item.outboundMainVnd;
    catEntry.outboundRetailValueVnd += item.outboundRetailVnd;
    catEntry.totalUsageValueVnd += item.totalUsageVnd;
    catEntry.closingMainValueVnd += item.closeMainVnd;
    catEntry.closingRetailValueVnd += item.closeRetailVnd;
    catEntry.closingValueVnd += item.closeTotalVnd;

    const bucketKey = classifyMovementBucket(item);
    const bucket = bucketMap.get(bucketKey)!;
    bucket.itemCount += 1;
    bucket.usageValueVnd += item.totalUsageVnd;
    bucket.closingValueVnd += item.closeTotalVnd;
  }

  totals.openMainVnd = roundVnd(totals.openMainVnd);
  totals.openRetailVnd = roundVnd(totals.openRetailVnd);
  totals.openTotalVnd = roundVnd(totals.openMainVnd + totals.openRetailVnd);
  totals.inboundVnd = roundVnd(totals.inboundVnd);
  totals.internalTransferVnd = roundVnd(totals.internalTransferVnd);
  totals.outboundMainVnd = roundVnd(totals.outboundMainVnd);
  totals.outboundRetailVnd = roundVnd(totals.outboundRetailVnd);
  totals.totalUsageVnd = roundVnd(
    totals.outboundMainVnd + totals.outboundRetailVnd,
  );
  totals.closeMainVnd = roundVnd(totals.closeMainVnd);
  totals.closeRetailVnd = roundVnd(totals.closeRetailVnd);
  totals.closeTotalVnd = roundVnd(totals.closeTotalVnd);

  const categories: HospitalReportCategorySummary[] = Array.from(
    categoryMap.entries(),
  )
    .map(([category, c]) => ({
      category,
      itemCount: c.itemCount,
      activeCount: c.activeCount,
      dormantCount: c.dormantCount,
      dormantValueVnd: roundVnd(c.dormantValueVnd),
      openingValueVnd: roundVnd(c.openingValueVnd),
      inboundValueVnd: roundVnd(c.inboundValueVnd),
      outboundMainValueVnd: roundVnd(c.outboundMainValueVnd),
      outboundRetailValueVnd: roundVnd(c.outboundRetailValueVnd),
      totalUsageValueVnd: roundVnd(c.totalUsageValueVnd),
      closingMainValueVnd: roundVnd(c.closingMainValueVnd),
      closingRetailValueVnd: roundVnd(c.closingRetailValueVnd),
      closingValueVnd: roundVnd(c.closingValueVnd),
      usageSharePercent: roundPercent(
        c.totalUsageValueVnd,
        totals.totalUsageVnd,
      ),
      closingSharePercent: roundPercent(c.closingValueVnd, totals.closeTotalVnd),
    }))
    .sort((a, b) => b.totalUsageValueVnd - a.totalUsageValueVnd);

  const topUsageItems = [...items]
    .filter((item) => item.totalUsageVnd > 0)
    .sort((a, b) => b.totalUsageVnd - a.totalUsageVnd)
    .slice(0, 10)
    .map((item) => toItemRank(item, totals.totalUsageVnd, totals.closeTotalVnd));

  const topRetailUsageItems = [...items]
    .filter((item) => item.outboundRetailVnd > 0)
    .sort((a, b) => b.outboundRetailVnd - a.outboundRetailVnd)
    .slice(0, 5)
    .map((item) => ({
      ...toItemRank(item, totals.outboundRetailVnd, totals.closeRetailVnd),
      usageSharePercent: roundPercent(
        item.outboundRetailVnd,
        totals.outboundRetailVnd,
      ),
    }));

  const topClosingStockItems = [...items]
    .filter((item) => item.closeTotalVnd > 0)
    .sort((a, b) => b.closeTotalVnd - a.closeTotalVnd)
    .slice(0, 5)
    .map((item) => toItemRank(item, totals.totalUsageVnd, totals.closeTotalVnd));

  const movementBuckets: HospitalMovementBucket[] = Array.from(
    bucketMap.entries(),
  ).map(([key, b]) => ({
    key,
    label: BUCKET_LABELS[key],
    itemCount: b.itemCount,
    itemSharePercent: roundPercent(b.itemCount, totals.totalItems),
    usageValueVnd: roundVnd(b.usageValueVnd),
    usageSharePercent: roundPercent(b.usageValueVnd, totals.totalUsageVnd),
    closingValueVnd: roundVnd(b.closingValueVnd),
    closingSharePercent: roundPercent(b.closingValueVnd, totals.closeTotalVnd),
  }));

  return {
    status: 'OK',
    totals,
    categories,
    topUsageItems,
    topRetailUsageItems,
    topClosingStockItems,
    movementBuckets,
  };
}

function isInternalRetailTransferDepartment(rawDept: string): boolean {
  const folded = foldVietnamese(rawDept).toLowerCase();
  return folded.startsWith('kho le');
}

function normalizeDepartmentDisplay(rawDept: string): string {
  const trimmed = trimText(rawDept);
  if (!trimmed) {
    return 'Khác';
  }
  const folded = foldVietnamese(trimmed).toLowerCase();
  for (const [pattern, canonical] of CANONICAL_DEPARTMENT_ALIASES) {
    if (pattern.test(folded)) {
      return canonical;
    }
  }
  return trimmed;
}

function isWithinRange(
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

/**
 * Iterates clinical Main Warehouse (`XuatKho`) dispatches within `range`,
 * excluding internal transfers to `Kho lẻ*`.
 */
function* iterFilteredMainDispatches(
  mainOutboundGrid: string[][],
  range?: RetailDateRange,
): Iterable<MainOutboundDispatch> {
  for (const entry of parseXuatKhoRows(mainOutboundGrid)) {
    if (!isWithinRange(entry.date, range)) {
      continue;
    }
    if (isInternalRetailTransferDepartment(entry.department)) {
      continue;
    }
    yield entry;
  }
}

/**
 * Combines clinical/ward dispatches from Main Warehouse (`XuatKho`, excluding
 * internal transfers to `Kho lẻ`) with Retail Warehouse (`nhap_su_dung kho le`)
 * into department rankings and daily consumption trend points.
 */
export function buildCrossDepartmentUsage(
  retailHistoryGrid: string[][],
  mainOutboundGrid: string[][],
  options: {
    range?: RetailDateRange;
    retailSourceStatus: CrossSourceStatus;
    mainSourceStatus: CrossSourceStatus;
  },
): CrossDepartmentUsageSummary {
  const deptAcc = new Map<
    string,
    { main: number; retail: number; txCount: number }
  >();
  const dayAcc = new Map<string, { main: number; retail: number }>();

  let totalMainUsageVnd = 0;
  let totalRetailUsageVnd = 0;

  if (options.retailSourceStatus === 'OK') {
    const retailEntries = parseRetailHistoryRows(retailHistoryGrid, options.range);
    for (const entry of retailEntries) {
      const value = entry.usageValueVnd ?? 0;
      const dept = normalizeDepartmentDisplay(entry.department);
      const d = deptAcc.get(dept) ?? { main: 0, retail: 0, txCount: 0 };
      d.retail += value;
      d.txCount += 1;
      deptAcc.set(dept, d);

      totalRetailUsageVnd += value;
      if (entry.date) {
        const day = dayAcc.get(entry.date) ?? { main: 0, retail: 0 };
        day.retail += value;
        dayAcc.set(entry.date, day);
      }
    }
  }

  if (options.mainSourceStatus === 'OK') {
    for (const entry of iterFilteredMainDispatches(
      mainOutboundGrid,
      options.range,
    )) {
      const value = entry.totalValueVnd ?? 0;
      const dept = normalizeDepartmentDisplay(entry.department);
      const d = deptAcc.get(dept) ?? { main: 0, retail: 0, txCount: 0 };
      d.main += value;
      d.txCount += 1;
      deptAcc.set(dept, d);

      totalMainUsageVnd += value;
      if (entry.date) {
        const day = dayAcc.get(entry.date) ?? { main: 0, retail: 0 };
        day.main += value;
        dayAcc.set(entry.date, day);
      }
    }
  }

  const departments: DepartmentUsageRow[] = Array.from(deptAcc.entries())
    .map(([department, d]) => ({
      department,
      mainUsageValueVnd: roundVnd(d.main),
      retailUsageValueVnd: roundVnd(d.retail),
      totalUsageValueVnd: roundVnd(d.main + d.retail),
      transactionCount: d.txCount,
    }))
    .filter((row) => row.totalUsageValueVnd > 0 || row.transactionCount > 0)
    .sort(
      (a, b) =>
        b.totalUsageValueVnd - a.totalUsageValueVnd ||
        b.transactionCount - a.transactionCount ||
        a.department.localeCompare(b.department, 'vi'),
    );

  const dailyTrend: DailyUsageTrendPoint[] = Array.from(dayAcc.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, d]) => ({
      date,
      mainUsageValueVnd: roundVnd(d.main),
      retailUsageValueVnd: roundVnd(d.retail),
      totalUsageValueVnd: roundVnd(d.main + d.retail),
    }));

  return {
    departments,
    dailyTrend,
    totalMainUsageVnd: roundVnd(totalMainUsageVnd),
    totalRetailUsageVnd: roundVnd(totalRetailUsageVnd),
    totalUsageVnd: roundVnd(totalMainUsageVnd + totalRetailUsageVnd),
    mainSourceStatus: options.mainSourceStatus,
    retailSourceStatus: options.retailSourceStatus,
  };
}

/**
 * Aggregates Main Warehouse (`XuatKho`) dispatches per normalized department and
 * month (`YYYY-MM`), excluding internal transfers to `Kho lẻ*` and counting
 * distinct normalized `Mã VT` codes alongside `SUM(Giá trị sử dụng)`.
 */
export function buildMonthlyDepartmentUsage(
  mainOutboundGrid: string[][],
  options: {
    range?: RetailDateRange;
    mainSourceStatus: CrossSourceStatus;
  },
): MonthlyDepartmentUsageSummary {
  if (options.mainSourceStatus !== 'OK') {
    return {
      months: [],
      departments: [],
      totalUsageVnd: 0,
      totalCatalogCount: 0,
      mainSourceStatus: options.mainSourceStatus,
    };
  }

  const monthSet = new Set<string>();
  const globalCatalog = new Set<string>();
  const deptAcc = new Map<
    string,
    {
      totalUsage: number;
      catalogKeys: Set<string>;
      byMonth: Map<string, { usage: number; catalogKeys: Set<string> }>;
    }
  >();

  let totalUsage = 0;

  for (const entry of iterFilteredMainDispatches(
    mainOutboundGrid,
    options.range,
  )) {
    if (!entry.date) {
      continue;
    }

    const month = entry.date.slice(0, 7);
    const dept = normalizeDepartmentDisplay(entry.department);
    const codeKey = normalizeCodeKey(entry.maVt);
    const value = entry.totalValueVnd ?? 0;

    monthSet.add(month);
    totalUsage += value;
    if (codeKey) {
      globalCatalog.add(codeKey);
    }

    let deptBucket = deptAcc.get(dept);
    if (!deptBucket) {
      deptBucket = {
        totalUsage: 0,
        catalogKeys: new Set<string>(),
        byMonth: new Map(),
      };
      deptAcc.set(dept, deptBucket);
    }

    deptBucket.totalUsage += value;
    if (codeKey) {
      deptBucket.catalogKeys.add(codeKey);
    }

    let monthBucket = deptBucket.byMonth.get(month);
    if (!monthBucket) {
      monthBucket = { usage: 0, catalogKeys: new Set<string>() };
      deptBucket.byMonth.set(month, monthBucket);
    }
    monthBucket.usage += value;
    if (codeKey) {
      monthBucket.catalogKeys.add(codeKey);
    }
  }

  const months = Array.from(monthSet).sort((a, b) => a.localeCompare(b));
  const departments: MonthlyDepartmentSeries[] = Array.from(deptAcc.entries())
    .map(([department, d]) => ({
      department,
      totalUsageValueVnd: roundVnd(d.totalUsage),
      totalCatalogCount: d.catalogKeys.size,
      points: months.map((month) => {
        const monthBucket = d.byMonth.get(month);
        return {
          month,
          usageValueVnd: roundVnd(monthBucket?.usage ?? 0),
          catalogCount: monthBucket?.catalogKeys.size ?? 0,
        };
      }),
    }))
    .filter(
      (row) => row.totalUsageValueVnd > 0 || row.totalCatalogCount > 0,
    )
    .sort(
      (a, b) =>
        b.totalUsageValueVnd - a.totalUsageValueVnd ||
        b.totalCatalogCount - a.totalCatalogCount ||
        a.department.localeCompare(b.department, 'vi'),
    );

  return {
    months,
    departments,
    totalUsageVnd: roundVnd(totalUsage),
    totalCatalogCount: globalCatalog.size,
    mainSourceStatus: options.mainSourceStatus,
  };
}
