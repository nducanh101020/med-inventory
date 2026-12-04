import {
  normalizeTaxId,
  parseVnDate,
  parseVnNumber,
  parseVnPercent,
  trimText,
} from '../sheets/vn-parser';
import type {
  TenderContract,
  TenderItem,
  TenderKpis,
} from './tenders.types';

const CONTRACT_COL = {
  STT: 0,
  TENDER_NAME: 1,
  PART_TITLE: 2,
  PART_CODE: 3,
  PLAN_DECISION: 4,
  PLANNED_VALUE: 5,
  AWARD_DECISION: 6,
  HOSPITAL_AWARD_DECISION: 7,
  NEGOTIATION_REF: 8,
  SUPPLIER: 9,
  TAX_ID: 10,
  CONTRACT_NUMBER: 11,
  SIGNED_DATE: 12,
  LIQUIDATED_DATE: 13,
  CONTRACT_VALUE: 14,
  ACCEPTED_VALUE: 15,
  LIQUIDATED_VALUE: 16,
  REMAINING_VALUE: 17,
  VALUE_IN_WORDS: 18,
} as const;

const ITEM_COL = {
  SUPPLIER: 0,
  PART_CODE: 1,
  CODE: 2,
  CONTRACT_NUMBER: 3,
  UNIT: 4,
  REQUESTING_DEPARTMENTS: 5,
  DESCRIPTION: 6,
  UNIT_PRICE: 7,
  AWARDED_QTY: 8,
  EXTRA_OPTION_QTY: 9,
  CALLED_QTY: 10,
  EXECUTED_QTY: 11,
  REMAINING_QTY: 12,
  EXECUTED_PERCENT: 13,
} as const;

const ITEM_DATA_START_ROW_INDEX = 4;

export function parseTenderContracts(grid: string[][]): TenderContract[] {
  const contracts: TenderContract[] = [];

  for (let rowIndex = 1; rowIndex < grid.length; rowIndex += 1) {
    const row = grid[rowIndex] ?? [];
    const stt = parseVnNumber(row[CONTRACT_COL.STT]);
    const partCode = trimText(row[CONTRACT_COL.PART_CODE]);

    if (stt === null || !Number.isInteger(stt) || stt <= 0 || !partCode) {
      continue;
    }

    contracts.push({
      stt,
      tenderName: trimText(row[CONTRACT_COL.TENDER_NAME]),
      partTitle: trimText(row[CONTRACT_COL.PART_TITLE]),
      partCode,
      planDecision: trimText(row[CONTRACT_COL.PLAN_DECISION]),
      plannedValueVnd: parseVnNumber(row[CONTRACT_COL.PLANNED_VALUE]),
      awardDecision: trimText(row[CONTRACT_COL.AWARD_DECISION]),
      hospitalAwardDecision: trimText(row[CONTRACT_COL.HOSPITAL_AWARD_DECISION]),
      negotiationRef: trimText(row[CONTRACT_COL.NEGOTIATION_REF]),
      supplier: trimText(row[CONTRACT_COL.SUPPLIER]),
      taxId: normalizeTaxId(row[CONTRACT_COL.TAX_ID]),
      contractNumber: trimText(row[CONTRACT_COL.CONTRACT_NUMBER]),
      signedDate:
        parseVnDate(row[CONTRACT_COL.SIGNED_DATE])?.isoDate ?? null,
      liquidatedDate:
        parseVnDate(row[CONTRACT_COL.LIQUIDATED_DATE])?.isoDate ?? null,
      contractValueVnd: parseVnNumber(row[CONTRACT_COL.CONTRACT_VALUE]),
      acceptedValueVnd: parseVnNumber(row[CONTRACT_COL.ACCEPTED_VALUE]),
      liquidatedValueVnd: parseVnNumber(row[CONTRACT_COL.LIQUIDATED_VALUE]),
      remainingValueVnd: parseVnNumber(row[CONTRACT_COL.REMAINING_VALUE]),
      valueInWords: trimText(row[CONTRACT_COL.VALUE_IN_WORDS]),
    });
  }

  return contracts;
}

export function parseTenderItems(grid: string[][]): TenderItem[] {
  const items: TenderItem[] = [];

  for (
    let rowIndex = ITEM_DATA_START_ROW_INDEX;
    rowIndex < grid.length;
    rowIndex += 1
  ) {
    const row = grid[rowIndex] ?? [];
    const code = trimText(row[ITEM_COL.CODE]);
    if (!code) {
      continue;
    }

    items.push({
      supplier: trimText(row[ITEM_COL.SUPPLIER]),
      partCode: trimText(row[ITEM_COL.PART_CODE]),
      code,
      contractNumber: trimText(row[ITEM_COL.CONTRACT_NUMBER]),
      unit: trimText(row[ITEM_COL.UNIT]),
      requestingDepartments: trimText(row[ITEM_COL.REQUESTING_DEPARTMENTS]),
      description: trimText(row[ITEM_COL.DESCRIPTION]),
      unitPriceVnd: parseVnNumber(row[ITEM_COL.UNIT_PRICE]),
      awardedQty: parseVnNumber(row[ITEM_COL.AWARDED_QTY]),
      extraOptionQty: parseVnNumber(row[ITEM_COL.EXTRA_OPTION_QTY]),
      calledQty: parseVnNumber(row[ITEM_COL.CALLED_QTY]),
      executedQty: parseVnNumber(row[ITEM_COL.EXECUTED_QTY]),
      remainingQty: parseVnNumber(row[ITEM_COL.REMAINING_QTY]),
      executedPercent: parseVnPercent(row[ITEM_COL.EXECUTED_PERCENT]),
      exhaustionAlertQty: null,
      exhaustionAlertStatus: 'UNLINKED',
    });
  }

  return items;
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
    contracts,
    items,
    kpis: {
      totalPackages: contracts.length,
      totalContractValueVnd,
      totalItems: items.length,
      parts: Array.from(partSet).sort((a, b) => a.localeCompare(b, 'vi')),
      suppliers: Array.from(supplierSet).sort((a, b) =>
        a.localeCompare(b, 'vi'),
      ),
    },
  };
}
