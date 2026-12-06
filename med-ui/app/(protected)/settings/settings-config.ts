import type {
  SheetSettingsResponse,
  UpdateSheetSettingsPayload,
} from '@/services/types';

export interface RangeFieldParts {
  tab: string;
  fromCell: string;
  toCell: string;
}

export interface SettingsFormState {
  summaryDate: string;
  retailUrl: string;
  retailSummary: RangeFieldParts;
  retailHistory: RangeFieldParts;
  mainUrl: string;
  mainSummary: RangeFieldParts;
  mainInbound: RangeFieldParts;
  mainOutbound: RangeFieldParts;
  tendersUrl: string;
  tendersContracts: RangeFieldParts;
  tendersItems: RangeFieldParts;
}

const FROM_CELL_PATTERN = /^A[1-9]\d*$/i;
const TO_CELL_PATTERN = /^[A-Z]{1,3}(?:[1-9]\d*)?$/i;

export function splitA1Range(range: string): RangeFieldParts {
  const bangIdx = range.indexOf('!');
  if (bangIdx === -1) {
    return { tab: range.trim(), fromCell: 'A1', toCell: 'Z' };
  }
  const tab = range.slice(0, bangIdx).trim();
  const cells = range.slice(bangIdx + 1).trim();
  const [fromCell = 'A1', toCell = 'Z'] = cells.split(':');
  return {
    tab,
    fromCell: fromCell.trim(),
    toCell: toCell.trim(),
  };
}

export function joinAndValidateA1Range(
  label: string,
  parts: RangeFieldParts,
): { ok: true; value: string } | { ok: false; error: string } {
  const tab = parts.tab.trim();
  const fromCell = parts.fromCell.trim().toUpperCase();
  const toCell = parts.toCell.trim().toUpperCase();

  if (!tab) {
    return { ok: false, error: `${label}: Tên tab không được để trống.` };
  }
  if (!FROM_CELL_PATTERN.test(fromCell)) {
    return {
      ok: false,
      error: `${label}: Ô bắt đầu phải bắt đầu ở cột A (ví dụ A1 hoặc A3).`,
    };
  }
  if (!TO_CELL_PATTERN.test(toCell)) {
    return {
      ok: false,
      error: `${label}: Ô kết thúc không hợp lệ (ví dụ Z hoặc Z500).`,
    };
  }

  return { ok: true, value: `${tab}!${fromCell}:${toCell}` };
}

export function buildFormStateFromResponse(
  data: SheetSettingsResponse,
): SettingsFormState {
  return {
    summaryDate: data.summaryDate,
    retailUrl:
      data.sheets.retailWarehouse.url ||
      data.sheets.retailWarehouse.spreadsheetId,
    retailSummary: splitA1Range(data.sheets.retailWarehouse.summaryRange),
    retailHistory: splitA1Range(data.sheets.retailWarehouse.historyRange),
    mainUrl:
      data.sheets.mainWarehouse.url || data.sheets.mainWarehouse.spreadsheetId,
    mainSummary: splitA1Range(data.sheets.mainWarehouse.summaryRange),
    mainInbound: splitA1Range(data.sheets.mainWarehouse.inboundRange),
    mainOutbound: splitA1Range(data.sheets.mainWarehouse.outboundRange),
    tendersUrl: data.sheets.tenders.url || data.sheets.tenders.spreadsheetId,
    tendersContracts: splitA1Range(data.sheets.tenders.contractsRange),
    tendersItems: splitA1Range(data.sheets.tenders.itemsRange),
  };
}

export function buildUpdatePayloadFromForm(
  form: SettingsFormState,
):
  | { ok: true; payload: UpdateSheetSettingsPayload }
  | { ok: false; error: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.summaryDate.trim())) {
    return { ok: false, error: 'Ngày tổng hợp phải đúng định dạng YYYY-MM-DD.' };
  }
  if (!form.retailUrl.trim() || !form.mainUrl.trim() || !form.tendersUrl.trim()) {
    return {
      ok: false,
      error: 'Link hoặc ID Google Sheet của cả 3 phân hệ không được để trống.',
    };
  }

  const retailSummary = joinAndValidateA1Range(
    'Kho Lẻ (XNT_KHOLE)',
    form.retailSummary,
  );
  if (!retailSummary.ok) return retailSummary;

  const retailHistory = joinAndValidateA1Range(
    'Kho Lẻ (nhap_su_dung kho le)',
    form.retailHistory,
  );
  if (!retailHistory.ok) return retailHistory;

  const mainSummary = joinAndValidateA1Range(
    'Kho Chính (TongHop)',
    form.mainSummary,
  );
  if (!mainSummary.ok) return mainSummary;

  const mainInbound = joinAndValidateA1Range(
    'Kho Chính (NhapKho)',
    form.mainInbound,
  );
  if (!mainInbound.ok) return mainInbound;

  const mainOutbound = joinAndValidateA1Range(
    'Kho Chính (XuatKho)',
    form.mainOutbound,
  );
  if (!mainOutbound.ok) return mainOutbound;

  const tendersContracts = joinAndValidateA1Range(
    'Thầu (Gói thầu)',
    form.tendersContracts,
  );
  if (!tendersContracts.ok) return tendersContracts;

  const tendersItems = joinAndValidateA1Range(
    'Thầu (VTTH)',
    form.tendersItems,
  );
  if (!tendersItems.ok) return tendersItems;

  return {
    ok: true,
    payload: {
      summaryDate: form.summaryDate.trim(),
      sheets: {
        retailWarehouse: {
          spreadsheetLinkOrId: form.retailUrl.trim(),
          summaryRange: retailSummary.value,
          historyRange: retailHistory.value,
        },
        mainWarehouse: {
          spreadsheetLinkOrId: form.mainUrl.trim(),
          summaryRange: mainSummary.value,
          inboundRange: mainInbound.value,
          outboundRange: mainOutbound.value,
        },
        tenders: {
          spreadsheetLinkOrId: form.tendersUrl.trim(),
          contractsRange: tendersContracts.value,
          itemsRange: tendersItems.value,
        },
      },
    },
  };
}
