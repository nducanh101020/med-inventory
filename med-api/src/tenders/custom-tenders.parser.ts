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

interface PresetColumnSpec {
  partCodeFallback: number;
  codeFallback: number;
  contractNumberFallback: number;
  unitFallback: number;
  requestingDepartmentsFallback: number;
  descriptionFallback: number;
  tradeNameFallback: number;
  extraOptionQty: { targets: readonly string[]; fallback: number };
  calledQty: { targets: readonly string[]; fallback: number };
  executedQtyFallback: number;
  remainingQty: { targets: readonly string[]; fallback: number };
  executedPercent: { targets: readonly string[]; fallback: number };
}

const CUSTOM_ITEM_COLUMN_SPECS: Record<
  TenderSourceFormatPreset,
  PresetColumnSpec
> = {
  vtth: {
    partCodeFallback: 1,
    codeFallback: 2,
    contractNumberFallback: 3,
    unitFallback: 4,
    requestingDepartmentsFallback: 5,
    descriptionFallback: 6,
    tradeNameFallback: -1,
    extraOptionQty: {
      targets: ['Tùy chọn mua thêm', 'Tùy chọn mua thêm 30%'],
      fallback: 9,
    },
    calledQty: {
      targets: ['Gọi hàng', 'Số lượng gọi trong thầu'],
      fallback: 10,
    },
    executedQtyFallback: 11,
    remainingQty: {
      targets: ['Còn lại thầu', 'Còn lại'],
      fallback: 12,
    },
    executedPercent: {
      targets: ['% đã thực hiện', '% đã sử dụng'],
      fallback: 13,
    },
  },
  hcxn: {
    partCodeFallback: 2,
    codeFallback: 3,
    contractNumberFallback: 1,
    unitFallback: 6,
    requestingDepartmentsFallback: -1,
    descriptionFallback: 4,
    tradeNameFallback: 5,
    extraOptionQty: {
      targets: ['Tùy chọn mua thêm 30%', 'Tùy chọn mua thêm'],
      fallback: 11,
    },
    calledQty: {
      targets: ['Số lượng gọi trong thầu', 'Gọi hàng'],
      fallback: 10,
    },
    executedQtyFallback: 16,
    remainingQty: {
      targets: ['Còn lại', 'Còn lại thầu'],
      fallback: 18,
    },
    executedPercent: {
      targets: ['% đã sử dụng', '% đã thực hiện'],
      fallback: 20,
    },
  },
};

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

  const spec = CUSTOM_ITEM_COLUMN_SPECS[formatPreset];
  const headers = grid[layout.headerRowIndex] ?? [];
  const codeCol = resolveHeaderIndex(headers, 'Mã', spec.codeFallback);
  const col = {
    supplier: resolveHeaderIndex(headers, 'Đơn vị cung cấp', 0),
    partCode: resolvePartCodeIndex(headers, codeCol, spec.partCodeFallback),
    code: codeCol,
    contractNumber: resolveHeaderIndex(
      headers,
      'Số hợp đồng',
      spec.contractNumberFallback,
    ),
    unit: resolveHeaderIndex(headers, 'Đơn vị tính', spec.unitFallback),
    requestingDepartments: resolveHeaderIndex(
      headers,
      'Các khoa dự trù',
      spec.requestingDepartmentsFallback,
    ),
    description: resolveHeaderIndex(
      headers,
      'Danh mục',
      spec.descriptionFallback,
    ),
    tradeName: resolveHeaderIndex(
      headers,
      'Tên thương mại',
      spec.tradeNameFallback,
    ),
    unitPrice: resolveHeaderIndex(headers, 'Đơn giá', 7),
    awardedQty: resolveHeaderIndex(headers, 'Số lượng trúng thầu', 8),
    extraOptionQty: resolveFirstHeaderIndex(
      headers,
      spec.extraOptionQty.targets,
      spec.extraOptionQty.fallback,
    ),
    calledQty: resolveFirstHeaderIndex(
      headers,
      spec.calledQty.targets,
      spec.calledQty.fallback,
    ),
    executedQty: resolveHeaderIndex(
      headers,
      'Số lượng đã thực hiện',
      spec.executedQtyFallback,
    ),
    remainingQty: resolveFirstHeaderIndex(
      headers,
      spec.remainingQty.targets,
      spec.remainingQty.fallback,
    ),
    executedPercent: resolveFirstHeaderIndex(
      headers,
      spec.executedPercent.targets,
      spec.executedPercent.fallback,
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
