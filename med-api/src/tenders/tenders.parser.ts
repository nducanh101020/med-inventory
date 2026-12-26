import {
  normalizeTaxId,
  parseIsoOrVnDate,
  parseVnDate,
  parseVnNumber,
  parseVnPercent,
  trimText,
} from '../sheets/vn-parser';
import type {
  MonthlyInvoicePoint,
  TenderContract,
  TenderItem,
  TenderKpis,
} from './tenders.types';

const FOOTER_SUPPLIER_LABELS = new Set(['việt đông', 'y khoa', 'lê lợi']);
const ITEM_DATA_START_ROW_INDEX = 4;

export const REMAINING_VALUE_HEADERS = [
  'Còn lại',
  'Giá trị còn lại',
  'Còn lại hợp đồng',
  'Giá trị còn lại hợp đồng',
  'Giá trị còn lại của gói thầu',
  'Còn lại gói thầu',
] as const;

function normalizeHeaderText(value: unknown): string {
  return trimText(value).replace(/\s+/g, ' ').toLowerCase();
}

export function findHeaderIndices(headers: string[], target: string): number[] {
  const normalizedTarget = normalizeHeaderText(target);
  const indices: number[] = [];
  for (let i = 0; i < headers.length; i += 1) {
    if (normalizeHeaderText(headers[i]) === normalizedTarget) {
      indices.push(i);
    }
  }
  return indices;
}

export function resolveHeaderIndex(
  headers: string[],
  target: string,
  fallbackIndex: number,
  occurrence = 0,
): number {
  const matches = findHeaderIndices(headers, target);
  return matches[occurrence] ?? fallbackIndex;
}

/**
 * Resolve the first matching header from a prioritized list of aliases,
 * falling back to `fallbackIndex` only when none of the aliases match.
 */
export function resolveAnyHeaderIndex(
  headers: string[],
  targets: readonly string[],
  fallbackIndex: number,
  occurrence = 0,
): number {
  for (const target of targets) {
    const matches = findHeaderIndices(headers, target);
    if (matches[occurrence] !== undefined) {
      return matches[occurrence];
    }
  }
  return fallbackIndex;
}

export function parseTenderContracts(grid: string[][]): TenderContract[] {
  if (grid.length <= 1) {
    return [];
  }

  const headers = grid[0] ?? [];
  const col = {
    stt: resolveHeaderIndex(headers, 'STT', 0),
    tenderName: resolveHeaderIndex(headers, 'Tên gói thầu', 1),
    partTitle: resolveHeaderIndex(headers, 'Các phần trúng thầu', 2),
    partCode: resolveHeaderIndex(headers, 'Phần', 3),
    planDecision: resolveHeaderIndex(
      headers,
      'Quyết định phê duyệt Kế hoạch',
      4,
    ),
    plannedValue: resolveHeaderIndex(headers, 'Giá trị các phần', 5, 0),
    awardDecision: resolveHeaderIndex(
      headers,
      'Quyết định phê duyệt KQLCNT',
      6,
    ),
    hospitalAwardDecision: resolveHeaderIndex(
      headers,
      'Quyết định phê duyệt KQLCNT (BV)',
      7,
    ),
    negotiationRef: resolveHeaderIndex(
      headers,
      'Thương thảo hợp đồng số.. ngày...',
      8,
    ),
    supplier: resolveHeaderIndex(headers, 'Đơn vị cung cấp', 9),
    taxId: resolveHeaderIndex(headers, 'Mã Số Thuế', 10),
    contractNumber: resolveHeaderIndex(headers, 'Số Hợp đồng', 11),
    signedDate: resolveHeaderIndex(headers, 'Ngày ký hợp đồng', 12),
    liquidatedDate: resolveHeaderIndex(headers, 'Ngày thanh lý hợp đồng', 13),
    contractValue: resolveHeaderIndex(headers, 'Giá trị các phần', 14, 1),
    acceptedValue: resolveHeaderIndex(
      headers,
      'Giá trị hàng hóa đã nghiệm thu',
      15,
    ),
    remainingValue: resolveAnyHeaderIndex(headers, REMAINING_VALUE_HEADERS, 16),
    valueInWords: resolveHeaderIndex(
      headers,
      'Giá trị hợp đồng bằng chữ',
      18,
    ),
  };

  const liquidatedHeaderIndex = findHeaderIndices(
    headers,
    'Thanh lý hợp đồng',
  )[0];
  const liquidatedColIndex =
    liquidatedHeaderIndex ?? (col.remainingValue !== 16 ? 16 : -1);

  const contracts: TenderContract[] = [];

  for (let rowIndex = 1; rowIndex < grid.length; rowIndex += 1) {
    const row = grid[rowIndex] ?? [];
    const stt = parseVnNumber(row[col.stt]);
    const partCode = trimText(row[col.partCode]);

    if (
      stt === null ||
      !Number.isInteger(stt) ||
      stt <= 0 ||
      !partCode ||
      FOOTER_SUPPLIER_LABELS.has(partCode.toLowerCase())
    ) {
      continue;
    }

    contracts.push({
      stt,
      tenderName: trimText(row[col.tenderName]),
      partTitle: trimText(row[col.partTitle]),
      partCode,
      planDecision: trimText(row[col.planDecision]),
      plannedValueVnd: parseVnNumber(row[col.plannedValue]),
      awardDecision: trimText(row[col.awardDecision]),
      hospitalAwardDecision: trimText(row[col.hospitalAwardDecision]),
      negotiationRef: trimText(row[col.negotiationRef]),
      supplier: trimText(row[col.supplier]),
      taxId: normalizeTaxId(row[col.taxId]),
      contractNumber: trimText(row[col.contractNumber]),
      signedDate: parseVnDate(row[col.signedDate])?.isoDate ?? null,
      liquidatedDate: parseVnDate(row[col.liquidatedDate])?.isoDate ?? null,
      contractValueVnd: parseVnNumber(row[col.contractValue]),
      acceptedValueVnd: parseVnNumber(row[col.acceptedValue]),
      liquidatedValueVnd:
        liquidatedColIndex >= 0
          ? parseVnNumber(row[liquidatedColIndex])
          : null,
      remainingValueVnd: parseVnNumber(row[col.remainingValue]),
      valueInWords: trimText(row[col.valueInWords]),
    });
  }

  return contracts;
}

export function parseTenderItems(grid: string[][]): TenderItem[] {
  if (grid.length <= ITEM_DATA_START_ROW_INDEX) {
    return [];
  }

  const headers = grid[0] ?? [];
  const col = {
    supplier: resolveHeaderIndex(headers, 'Đơn vị cung cấp', 0),
    partCode: 1,
    code: resolveHeaderIndex(headers, 'Mã', 2),
    contractNumber: resolveHeaderIndex(headers, 'Số hợp đồng', 3),
    unit: resolveHeaderIndex(headers, 'Đơn vị tính', 4),
    requestingDepartments: resolveHeaderIndex(headers, 'Các khoa dự trù', 5),
    description: resolveHeaderIndex(headers, 'Danh mục', 6),
    unitPrice: resolveHeaderIndex(headers, 'Đơn giá', 7),
    awardedQty: resolveHeaderIndex(headers, 'Số lượng trúng thầu', 8),
    extraOptionQty: resolveHeaderIndex(headers, 'Tùy chọn mua thêm', 9),
    calledQty: resolveHeaderIndex(headers, 'Gọi hàng', 10),
    executedQty: resolveHeaderIndex(headers, 'Số lượng đã thực hiện', 11),
    remainingQty: resolveHeaderIndex(headers, 'Còn lại thầu', 12),
    executedPercent: resolveHeaderIndex(headers, '% đã thực hiện', 13),
  };

  const items: TenderItem[] = [];

  for (
    let rowIndex = ITEM_DATA_START_ROW_INDEX;
    rowIndex < grid.length;
    rowIndex += 1
  ) {
    const row = grid[rowIndex] ?? [];
    const code = trimText(row[col.code]);
    if (!code) {
      continue;
    }

    items.push({
      supplier: trimText(row[col.supplier]),
      partCode: trimText(row[col.partCode]),
      code,
      contractNumber: trimText(row[col.contractNumber]),
      unit: trimText(row[col.unit]),
      requestingDepartments: trimText(row[col.requestingDepartments]),
      description: trimText(row[col.description]),
      unitPriceVnd: parseVnNumber(row[col.unitPrice]),
      awardedQty: parseVnNumber(row[col.awardedQty]),
      extraOptionQty: parseVnNumber(row[col.extraOptionQty]),
      calledQty: parseVnNumber(row[col.calledQty]),
      executedQty: parseVnNumber(row[col.executedQty]),
      remainingQty: parseVnNumber(row[col.remainingQty]),
      executedPercent: parseVnPercent(row[col.executedPercent]),
    });
  }

  return items;
}

export function buildTendersKpis(
  contracts: TenderContract[],
  items: TenderItem[],
): TenderKpis {
  const partSet = new Set<string>();
  const supplierSet = new Set<string>();
  let totalContractValueVnd = 0;

  for (const contract of contracts) {
    if (contract.partCode) {
      partSet.add(contract.partCode);
    }
    if (contract.supplier) {
      supplierSet.add(contract.supplier);
    }
    totalContractValueVnd +=
      contract.contractValueVnd ?? contract.plannedValueVnd ?? 0;
  }

  for (const item of items) {
    if (item.partCode) {
      partSet.add(item.partCode);
    }
    if (item.supplier) {
      supplierSet.add(item.supplier);
    }
  }

  return {
    totalPackages: contracts.length,
    totalContractValueVnd,
    totalItems: items.length,
    parts: Array.from(partSet).sort((a, b) => a.localeCompare(b, 'vi')),
    suppliers: Array.from(supplierSet).sort((a, b) =>
      a.localeCompare(b, 'vi'),
    ),
  };
}

export function buildTendersDataset(
  contractsGrid: string[][],
  itemsGrid: string[][],
): {
  contracts: TenderContract[];
  items: TenderItem[];
  kpis: TenderKpis;
} {
  const contracts = parseTenderContracts(contractsGrid);
  const items = parseTenderItems(itemsGrid);

  return {
    contracts,
    items,
    kpis: buildTendersKpis(contracts, items),
  };
}

const INVOICE_DATE_HEADERS = [
  'Ngày xuất hoá đơn',
  'Ngày hoá đơn',
  'Ngày hóa đơn',
  'Ngày nhập',
  'Ngày',
] as const;

const INVOICE_AMOUNT_HEADERS = [
  'Số tiền hoá đơn',
  'Số tiền hóa đơn',
  'Số tiền',
  'Thành tiền',
  'Tổng tiền',
] as const;

/**
 * Parse tab hóa đơn (`Hoa don - VT` hoặc `Hoá đơn HC`), cộng dồn số tiền
 * và số lượng hóa đơn theo từng tháng `YYYY-MM`. Các dòng trống hoặc dòng
 * tổng cộng ở cuối bảng không có ngày hợp lệ sẽ tự động bị bỏ qua.
 */
export function parseInvoiceAmountsByMonth(
  grid: string[][],
): Map<string, { amountVnd: number; count: number }> {
  const byMonth = new Map<string, { amountVnd: number; count: number }>();
  if (grid.length <= 1) {
    return byMonth;
  }

  let headerRowIndex = 0;
  const scanLimit = Math.min(grid.length, 5);
  for (let i = 0; i < scanLimit; i += 1) {
    const row = grid[i] ?? [];
    if (
      row.some((cell) => {
        const normalized = normalizeHeaderText(cell);
        return (
          normalized.includes('ngày xuất hoá đơn') ||
          normalized.includes('ngày hoá đơn') ||
          normalized.includes('ngày hóa đơn') ||
          normalized.includes('số tiền')
        );
      })
    ) {
      headerRowIndex = i;
      break;
    }
  }

  const headers = grid[headerRowIndex] ?? [];
  const dateCol = resolveAnyHeaderIndex(headers, INVOICE_DATE_HEADERS, 2);
  const amountCol = resolveAnyHeaderIndex(headers, INVOICE_AMOUNT_HEADERS, 4);

  for (let i = headerRowIndex + 1; i < grid.length; i += 1) {
    const row = grid[i] ?? [];
    const parsedDate = parseIsoOrVnDate(row[dateCol]);
    if (!parsedDate) {
      continue;
    }
    const amountVnd = Math.round(parseVnNumber(row[amountCol]) ?? 0);
    const month = parsedDate.isoDate.slice(0, 7);
    const existing = byMonth.get(month);
    if (existing) {
      existing.amountVnd += amountVnd;
      existing.count += 1;
    } else {
      byMonth.set(month, { amountVnd, count: 1 });
    }
  }

  return byMonth;
}

export function buildMonthlyInvoicesSummary(
  vtGrid: string[][],
  hcGrid: string[][],
): {
  months: MonthlyInvoicePoint[];
  totals: { vtAmountVnd: number; hcAmountVnd: number; totalAmountVnd: number };
} {
  const vtByMonth = parseInvoiceAmountsByMonth(vtGrid);
  const hcByMonth = parseInvoiceAmountsByMonth(hcGrid);

  const monthKeys = Array.from(
    new Set([...vtByMonth.keys(), ...hcByMonth.keys()]),
  ).sort((a, b) => a.localeCompare(b));

  let vtTotal = 0;
  let hcTotal = 0;

  const months: MonthlyInvoicePoint[] = monthKeys.map((month) => {
    const vt = vtByMonth.get(month) ?? { amountVnd: 0, count: 0 };
    const hc = hcByMonth.get(month) ?? { amountVnd: 0, count: 0 };
    vtTotal += vt.amountVnd;
    hcTotal += hc.amountVnd;
    return {
      month,
      vtAmountVnd: vt.amountVnd,
      hcAmountVnd: hc.amountVnd,
      vtCount: vt.count,
      hcCount: hc.count,
      totalAmountVnd: vt.amountVnd + hc.amountVnd,
    };
  });

  return {
    months,
    totals: {
      vtAmountVnd: vtTotal,
      hcAmountVnd: hcTotal,
      totalAmountVnd: vtTotal + hcTotal,
    },
  };
}
