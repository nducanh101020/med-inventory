import {
  normalizeTaxId,
  parseVnDate,
  parseVnNumber,
  parseVnPercent,
  trimText,
} from '../sheets/vn-parser';
import {
  buildTendersKpis,
  REMAINING_VALUE_HEADERS,
  resolveAnyHeaderIndex,
  resolveHeaderIndex,
} from './tenders.parser';
import type {
  TenderContract,
  TenderItem,
  TenderKpis,
} from './tenders.types';

const HCXN_HEADER_ROW_INDEX = 1;
const HCXN_ITEM_START_ROW_INDEX = 5;

function normalizeWhitespace(value: unknown): string {
  return trimText(value).replace(/\s+/g, ' ');
}

export function parseChemicalTenderContracts(
  grid: string[][],
): TenderContract[] {
  if (grid.length <= 1) {
    return [];
  }

  const headers = grid[0] ?? [];
  const col = {
    stt: resolveHeaderIndex(headers, 'STT', 0),
    tenderName: resolveHeaderIndex(headers, 'Tên gói thầu', 1),
    partTitle: resolveHeaderIndex(headers, 'Các phần trúng thầu', 2),
    planDecision: resolveHeaderIndex(
      headers,
      'Quyết định phê duyệt Kế hoạch',
      3,
    ),
    plannedValue: resolveHeaderIndex(headers, 'Giá gói thầu', 4),
    awardDecision: resolveHeaderIndex(
      headers,
      'Quyết định phê duyệt KQLCNT',
      5,
    ),
    negotiationRef: resolveHeaderIndex(
      headers,
      'Thương thảo hợp đồng số.. ngày...',
      7,
    ),
    supplier: resolveHeaderIndex(headers, 'Đơn vị cung cấp', 8),
    taxId: resolveHeaderIndex(headers, 'Mã Số Thuế', 9),
    contractNumber: resolveHeaderIndex(headers, 'Số Hợp đồng', 10),
    signedDate: resolveHeaderIndex(headers, 'Ngày ký hợp đồng', 11),
    liquidatedDate: resolveHeaderIndex(headers, 'Ngày thanh lý hợp đồng', 12),
    contractValue: resolveHeaderIndex(headers, 'Giá trị hợp đồng', 13),
    acceptedValue: resolveHeaderIndex(
      headers,
      'Giá trị hàng hóa đã nghiệm thu',
      14,
    ),
    liquidatedValue: resolveHeaderIndex(headers, 'Thanh lý hợp đồng', 15),
    remainingValue: resolveAnyHeaderIndex(headers, REMAINING_VALUE_HEADERS, 16),
    valueInWords: resolveHeaderIndex(headers, 'Giá trị hợp đồng bằng chữ', 17),
  };

  const contracts: TenderContract[] = [];
  let nextStt = 1;

  for (let rowIndex = 1; rowIndex < grid.length; rowIndex += 1) {
    const row = grid[rowIndex] ?? [];
    const partTitle = normalizeWhitespace(row[col.partTitle]);
    const supplier = normalizeWhitespace(row[col.supplier]);
    if (!partTitle || !supplier) {
      continue;
    }

    const parsedStt = parseVnNumber(row[col.stt]);
    const stt =
      parsedStt !== null && Number.isInteger(parsedStt) && parsedStt > 0
        ? parsedStt
        : nextStt;
    nextStt = Math.max(nextStt + 1, stt + 1);

    contracts.push({
      stt,
      tenderName: normalizeWhitespace(row[col.tenderName]),
      partTitle,
      partCode: '',
      planDecision: trimText(row[col.planDecision]),
      plannedValueVnd: parseVnNumber(row[col.plannedValue]),
      awardDecision: trimText(row[col.awardDecision]),
      hospitalAwardDecision: '',
      negotiationRef: trimText(row[col.negotiationRef]),
      supplier,
      taxId: normalizeTaxId(row[col.taxId]),
      contractNumber: trimText(row[col.contractNumber]),
      signedDate: parseVnDate(row[col.signedDate])?.isoDate ?? null,
      liquidatedDate: parseVnDate(row[col.liquidatedDate])?.isoDate ?? null,
      contractValueVnd: parseVnNumber(row[col.contractValue]),
      acceptedValueVnd: parseVnNumber(row[col.acceptedValue]),
      liquidatedValueVnd: parseVnNumber(row[col.liquidatedValue]),
      remainingValueVnd: parseVnNumber(row[col.remainingValue]),
      valueInWords: normalizeWhitespace(row[col.valueInWords]),
    });
  }

  return contracts;
}

export function parseChemicalTenderItems(grid: string[][]): TenderItem[] {
  if (grid.length <= HCXN_ITEM_START_ROW_INDEX) {
    return [];
  }

  const headers = grid[HCXN_HEADER_ROW_INDEX] ?? [];
  const col = {
    supplier: resolveHeaderIndex(headers, 'Đơn vị cung cấp', 0),
    contractNumber: resolveHeaderIndex(headers, 'Số hợp đồng', 1),
    partCode: 2,
    code: resolveHeaderIndex(headers, 'Mã', 3),
    description: resolveHeaderIndex(headers, 'Danh mục', 4),
    tradeName: resolveHeaderIndex(headers, 'Tên thương mại', 5),
    unit: resolveHeaderIndex(headers, 'Đơn vị tính', 6),
    unitPrice: resolveHeaderIndex(headers, 'Đơn giá', 7),
    awardedQty: resolveHeaderIndex(headers, 'Số lượng trúng thầu', 8),
    calledQty: resolveHeaderIndex(headers, 'Số lượng gọi trong thầu', 10),
    extraOptionQty: resolveHeaderIndex(headers, 'Tùy chọn mua thêm 30%', 11),
    executedQty: resolveHeaderIndex(headers, 'Số lượng đã thực hiện', 16),
    remainingQty: resolveHeaderIndex(headers, 'Còn lại', 18),
    executedPercent: resolveHeaderIndex(headers, '% đã sử dụng', 20),
  };

  const items: TenderItem[] = [];

  for (
    let rowIndex = HCXN_ITEM_START_ROW_INDEX;
    rowIndex < grid.length;
    rowIndex += 1
  ) {
    const row = grid[rowIndex] ?? [];
    const code = trimText(row[col.code]);
    if (!code || code === 'Mã') {
      continue;
    }

    items.push({
      supplier: normalizeWhitespace(row[col.supplier]),
      partCode: trimText(row[col.partCode]),
      code,
      contractNumber: trimText(row[col.contractNumber]),
      unit: trimText(row[col.unit]),
      requestingDepartments: '',
      description: normalizeWhitespace(row[col.description]),
      tradeName: normalizeWhitespace(row[col.tradeName]),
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

export function buildChemicalTendersDataset(
  contractsGrid: string[][],
  itemsGrid: string[][],
): {
  contracts: TenderContract[];
  items: TenderItem[];
  kpis: TenderKpis;
} {
  const contracts = parseChemicalTenderContracts(contractsGrid);
  const items = parseChemicalTenderItems(itemsGrid);

  return {
    contracts,
    items,
    kpis: buildTendersKpis(contracts, items),
  };
}
