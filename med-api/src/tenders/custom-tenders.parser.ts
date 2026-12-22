import type { TenderSourceFormatPreset } from '../settings/sheet-config.types';
import {
  parseVnNumber,
  parseVnPercent,
  trimText,
} from '../sheets/vn-parser';
import { parseChemicalTenderContracts } from './chemical-tenders.parser';
import {
  buildTendersKpis,
  findHeaderIndices,
  parseTenderContracts,
  resolveHeaderIndex,
} from './tenders.parser';
import type {
  TenderContract,
  TenderItem,
  TenderKpis,
} from './tenders.types';

const MAX_HEADER_SCAN_ROWS = 5;
const VTTH_DEFAULT_START_ROW_INDEX = 4;
const HCXN_DEFAULT_HEADER_ROW_INDEX = 1;
const HCXN_DEFAULT_START_ROW_INDEX = 5;

function normalizeWhitespace(value: unknown): string {
  return trimText(value).replace(/\s+/g, ' ');
}

function resolveFirstHeaderIndex(
  headers: string[],
  targets: readonly string[],
  fallbackIndex: number,
): number {
  for (const target of targets) {
    const matches = findHeaderIndices(headers, target);
    if (matches.length > 0) {
      return matches[0];
    }
  }
  return fallbackIndex;
}

function resolvePartCodeIndex(
  headers: string[],
  codeIndex: number,
  fallbackIndex: number,
): number {
  const explicit = findHeaderIndices(headers, 'Phần');
  if (explicit.length > 0) {
    return explicit[0];
  }
  if (codeIndex > 0 && trimText(headers[codeIndex - 1]) === '') {
    return codeIndex - 1;
  }
  return fallbackIndex;
}

function findAdaptiveItemsHeaderRow(
  grid: string[][],
  formatPreset: TenderSourceFormatPreset,
): { headerRowIndex: number; dataStartRowIndex: number } | null {
  const scanLimit = Math.min(MAX_HEADER_SCAN_ROWS, grid.length);
  for (let rowIndex = 0; rowIndex < scanLimit; rowIndex += 1) {
    const row = grid[rowIndex] ?? [];
    if (row.some((cell) => trimText(cell).toLowerCase() === 'mã')) {
      return {
        headerRowIndex: rowIndex,
        dataStartRowIndex: rowIndex + 1,
      };
    }
  }

  const fallbackHeaderRowIndex =
    formatPreset === 'hcxn' ? HCXN_DEFAULT_HEADER_ROW_INDEX : 0;
  const fallbackStartRowIndex =
    formatPreset === 'hcxn'
      ? HCXN_DEFAULT_START_ROW_INDEX
      : VTTH_DEFAULT_START_ROW_INDEX;

  if (grid.length <= fallbackStartRowIndex) {
    return null;
  }

  return {
    headerRowIndex: fallbackHeaderRowIndex,
    dataStartRowIndex: fallbackStartRowIndex,
  };
}

export function parseAdaptiveTenderItems(
  grid: string[][],
  formatPreset: TenderSourceFormatPreset,
): TenderItem[] {
  const layout = findAdaptiveItemsHeaderRow(grid, formatPreset);
  if (!layout || grid.length <= layout.dataStartRowIndex) {
    return [];
  }

  const headers = grid[layout.headerRowIndex] ?? [];
  const tradeNameMatches = findHeaderIndices(headers, 'Tên thương mại');
  const tradeNameCol =
    tradeNameMatches.length > 0
      ? tradeNameMatches[0]
      : formatPreset === 'hcxn'
        ? 5
        : -1;

  const isHcxn = formatPreset === 'hcxn';
  const codeCol = resolveHeaderIndex(headers, 'Mã', isHcxn ? 3 : 2);
  const col = {
    supplier: resolveHeaderIndex(headers, 'Đơn vị cung cấp', 0),
    partCode: resolvePartCodeIndex(headers, codeCol, isHcxn ? 2 : 1),
    code: codeCol,
    contractNumber: resolveHeaderIndex(
      headers,
      'Số hợp đồng',
      isHcxn ? 1 : 3,
    ),
    unit: resolveHeaderIndex(headers, 'Đơn vị tính', isHcxn ? 6 : 4),
    requestingDepartments: isHcxn
      ? resolveHeaderIndex(headers, 'Các khoa dự trù', -1)
      : resolveHeaderIndex(headers, 'Các khoa dự trù', 5),
    description: resolveHeaderIndex(headers, 'Danh mục', isHcxn ? 4 : 6),
    tradeName: tradeNameCol,
    unitPrice: resolveHeaderIndex(headers, 'Đơn giá', 7),
    awardedQty: resolveHeaderIndex(headers, 'Số lượng trúng thầu', 8),
    extraOptionQty: resolveFirstHeaderIndex(
      headers,
      isHcxn
        ? ['Tùy chọn mua thêm 30%', 'Tùy chọn mua thêm']
        : ['Tùy chọn mua thêm', 'Tùy chọn mua thêm 30%'],
      isHcxn ? 11 : 9,
    ),
    calledQty: resolveFirstHeaderIndex(
      headers,
      isHcxn
        ? ['Số lượng gọi trong thầu', 'Gọi hàng']
        : ['Gọi hàng', 'Số lượng gọi trong thầu'],
      10,
    ),
    executedQty: resolveHeaderIndex(
      headers,
      'Số lượng đã thực hiện',
      isHcxn ? 16 : 11,
    ),
    remainingQty: resolveFirstHeaderIndex(
      headers,
      isHcxn ? ['Còn lại', 'Còn lại thầu'] : ['Còn lại thầu', 'Còn lại'],
      isHcxn ? 18 : 12,
    ),
    executedPercent: resolveFirstHeaderIndex(
      headers,
      isHcxn
        ? ['% đã sử dụng', '% đã thực hiện']
        : ['% đã thực hiện', '% đã sử dụng'],
      isHcxn ? 20 : 13,
    ),
  };

  const items: TenderItem[] = [];

  for (
    let rowIndex = layout.dataStartRowIndex;
    rowIndex < grid.length;
    rowIndex += 1
  ) {
    const row = grid[rowIndex] ?? [];
    const code = trimText(row[col.code]);
    if (!code || code.toLowerCase() === 'mã') {
      continue;
    }

    const item: TenderItem = {
      supplier: normalizeWhitespace(row[col.supplier]),
      partCode: trimText(row[col.partCode]),
      code,
      contractNumber: trimText(row[col.contractNumber]),
      unit: trimText(row[col.unit]),
      requestingDepartments:
        col.requestingDepartments >= 0
          ? trimText(row[col.requestingDepartments])
          : '',
      description: normalizeWhitespace(row[col.description]),
      unitPriceVnd: parseVnNumber(row[col.unitPrice]),
      awardedQty: parseVnNumber(row[col.awardedQty]),
      extraOptionQty: parseVnNumber(row[col.extraOptionQty]),
      calledQty: parseVnNumber(row[col.calledQty]),
      executedQty: parseVnNumber(row[col.executedQty]),
      remainingQty: parseVnNumber(row[col.remainingQty]),
      executedPercent: parseVnPercent(row[col.executedPercent]),
    };

    if (col.tradeName >= 0) {
      item.tradeName = normalizeWhitespace(row[col.tradeName]);
    }

    items.push(item);
  }

  return items;
}

export function buildCustomTendersDataset(
  formatPreset: TenderSourceFormatPreset,
  contractsGrid: string[][],
  itemsGrid: string[][],
): {
  contracts: TenderContract[];
  items: TenderItem[];
  kpis: TenderKpis;
} {
  const contracts =
    formatPreset === 'hcxn'
      ? parseChemicalTenderContracts(contractsGrid)
      : parseTenderContracts(contractsGrid);
  const items = parseAdaptiveTenderItems(itemsGrid, formatPreset);

  return {
    contracts,
    items,
    kpis: buildTendersKpis(contracts, items),
  };
}
