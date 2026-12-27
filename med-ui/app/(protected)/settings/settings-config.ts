import type {
  SheetSettingsResponse,
  TenderSourceFormatPreset,
  UpdateSheetSettingsPayload,
  UpdateTenderSourcePayload,
} from '@/services/types';

export type SettingsTabKey =
  | 'retail'
  | 'main'
  | 'tenders'
  | 'chemicalTenders'
  | 'tenderSources'
  | 'orderConfirmation';

export interface RangeFieldParts {
  tab: string;
  fromCell: string;
  toCell: string;
}

export interface TenderSourceFormItem {
  key: string;
  id: string;
  isPersisted: boolean;
  idManuallyEdited?: boolean;
  name: string;
  formatPreset: TenderSourceFormatPreset;
  spreadsheetUrl: string;
  contractsRange: RangeFieldParts;
  itemsRange: RangeFieldParts;
  pinnedToSidebar: boolean;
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
  mainCatalog: RangeFieldParts;
  mainDeptUsageUrl: string;
  mainDeptUsageRange: RangeFieldParts;
  tendersUrl: string;
  tendersContracts: RangeFieldParts;
  tendersItems: RangeFieldParts;
  tendersInvoice: RangeFieldParts;
  chemicalTendersUrl: string;
  chemicalTendersContracts: RangeFieldParts;
  chemicalTendersItems: RangeFieldParts;
  chemicalTendersInvoice: RangeFieldParts;
  orderConfirmationUrl: string;
  orderConfirmationRange: RangeFieldParts;
  tenderSources: TenderSourceFormItem[];
}

const FROM_CELL_PATTERN = /^A[1-9]\d*$/i;
const ANY_FROM_CELL_PATTERN = /^[A-Z]{1,3}[1-9]\d*$/i;
const TO_CELL_PATTERN = /^[A-Z]{1,3}(?:[1-9]\d*)?$/i;
const SLUG_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

/**
 * Range mặc định của tab danh mục `DM_VatTu` (cột `K` = `Loại vật tư`).
 * Dùng khi cấu hình đã lưu chưa có ô range này (tương thích ngược).
 */
const DEFAULT_MAIN_CATALOG_RANGE = 'DM_VatTu!A1:K';
const DEFAULT_MAIN_DEPT_USAGE_RANGE = 'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA1:AF';
const DEFAULT_TENDERS_INVOICE_RANGE = 'Hoa don - VT!A1:F';
const DEFAULT_CHEMICAL_TENDERS_INVOICE_RANGE = 'Hoá đơn HC!A1:F';
const DEFAULT_ORDER_CONFIRMATION_RANGE = 'XacNhanGoiHang!A1:N';
const DEFAULT_CUSTOM_VTTH_ITEMS_RANGE = 'Ban nhap thong tin VTTH!A1:AA';

const DEFAULT_MODULE_RANGES = {
  retailSummary: 'XNT_KHOLE!A1:Z',
  retailHistory: 'nhap_su_dung kho le!A1:O',
  mainSummary: 'TongHop!A1:K',
  mainInbound: 'NhapKho!A1:L',
  mainOutbound: 'XuatKho!A1:L',
  mainCatalog: DEFAULT_MAIN_CATALOG_RANGE,
  tendersContracts: 'Thông tin gói thầu!A1:S',
  tendersItems: 'Ban nhap thong tin VTTH!A1:N',
  chemicalTendersContracts: 'Thông tin gói thầu!A1:T',
  chemicalTendersItems: 'Ban nhap thong tin HCXN!A1:U',
} as const;

export function slugifyTenderSourceId(name: string): string {
  return name
    .trim()
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getDefaultTenderSourceRanges(
  formatPreset: TenderSourceFormatPreset,
): { contractsRange: RangeFieldParts; itemsRange: RangeFieldParts } {
  return formatPreset === 'hcxn'
    ? {
        contractsRange: splitA1Range(
          DEFAULT_MODULE_RANGES.chemicalTendersContracts,
        ),
        itemsRange: splitA1Range(DEFAULT_MODULE_RANGES.chemicalTendersItems),
      }
    : {
        contractsRange: splitA1Range(DEFAULT_MODULE_RANGES.tendersContracts),
        itemsRange: splitA1Range(DEFAULT_CUSTOM_VTTH_ITEMS_RANGE),
      };
}

export function createEmptyTenderSourceItem(
  index: number,
  formatPreset: TenderSourceFormatPreset = 'vtth',
): TenderSourceFormItem {
  const defaults = getDefaultTenderSourceRanges(formatPreset);
  return {
    key: `new-source-${Date.now()}-${index}`,
    id: '',
    isPersisted: false,
    idManuallyEdited: false,
    name: '',
    formatPreset,
    spreadsheetUrl: '',
    contractsRange: defaults.contractsRange,
    itemsRange: defaults.itemsRange,
    pinnedToSidebar: false,
  };
}

function unquoteTabName(rawTab: string): string {
  const trimmed = rawTab.trim();
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/''/g, "'").trim();
  }
  return trimmed;
}

export function splitA1Range(range: string): RangeFieldParts {
  const bangIdx = range.lastIndexOf('!');
  if (bangIdx === -1) {
    return { tab: unquoteTabName(range), fromCell: 'A1', toCell: 'Z' };
  }
  const tab = unquoteTabName(range.slice(0, bangIdx));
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
  options?: { defaultRange?: string; anyStartColumn?: boolean },
): { ok: true; value: string } | { ok: false; error: string } {
  const tab = unquoteTabName(parts.tab);
  const fromCell = parts.fromCell.trim().toUpperCase();
  const toCell = parts.toCell.trim().toUpperCase();
  const fromPattern = options?.anyStartColumn
    ? ANY_FROM_CELL_PATTERN
    : FROM_CELL_PATTERN;
  const fromErrorMessage = options?.anyStartColumn
    ? `${label}: Ô bắt đầu không hợp lệ (ví dụ AA1 hoặc A1).`
    : `${label}: Ô bắt đầu phải bắt đầu ở cột A (ví dụ A1 hoặc A3).`;

  if (options?.defaultRange && (!tab || !fromCell || !toCell)) {
    if (fromCell && !fromPattern.test(fromCell)) {
      return {
        ok: false,
        error: fromErrorMessage,
      };
    }
    if (toCell && !TO_CELL_PATTERN.test(toCell)) {
      return {
        ok: false,
        error: `${label}: Ô kết thúc không hợp lệ (ví dụ Z hoặc Z500).`,
      };
    }
    return { ok: true, value: options.defaultRange };
  }

  if (!tab) {
    return { ok: false, error: `${label}: Tên tab không được để trống.` };
  }
  if (!fromPattern.test(fromCell)) {
    return {
      ok: false,
      error: fromErrorMessage,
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

export function getRangeValidationError(
  label: string,
  parts: RangeFieldParts,
  options?: { allowEmptyWhenUnconfigured?: boolean; anyStartColumn?: boolean },
): string | null {
  const result = joinAndValidateA1Range(
    label,
    parts,
    options?.allowEmptyWhenUnconfigured
      ? {
          defaultRange: 'A1:Z',
          anyStartColumn: options.anyStartColumn,
        }
      : { anyStartColumn: options?.anyStartColumn },
  );
  return result.ok ? null : result.error;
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
    mainCatalog: splitA1Range(
      data.sheets.mainWarehouse.catalogRange ?? DEFAULT_MAIN_CATALOG_RANGE,
    ),
    mainDeptUsageUrl:
      data.sheets.mainWarehouse.departmentUsageUrl ||
      data.sheets.mainWarehouse.departmentUsageSpreadsheetId ||
      '',
    mainDeptUsageRange: splitA1Range(
      data.sheets.mainWarehouse.departmentUsageRange ??
        DEFAULT_MAIN_DEPT_USAGE_RANGE,
    ),
    tendersUrl: data.sheets.tenders.url || data.sheets.tenders.spreadsheetId,
    tendersContracts: splitA1Range(data.sheets.tenders.contractsRange),
    tendersItems: splitA1Range(data.sheets.tenders.itemsRange),
    tendersInvoice: splitA1Range(
      data.sheets.tenders.invoiceRange ?? DEFAULT_TENDERS_INVOICE_RANGE,
    ),
    chemicalTendersUrl:
      data.sheets.chemicalTenders?.url ||
      data.sheets.chemicalTenders?.spreadsheetId ||
      '',
    chemicalTendersContracts: splitA1Range(
      data.sheets.chemicalTenders?.contractsRange ??
        'Thông tin gói thầu!A1:T',
    ),
    chemicalTendersItems: splitA1Range(
      data.sheets.chemicalTenders?.itemsRange ??
        'Ban nhap thong tin HCXN!A1:U',
    ),
    chemicalTendersInvoice: splitA1Range(
      data.sheets.chemicalTenders?.invoiceRange ??
        DEFAULT_CHEMICAL_TENDERS_INVOICE_RANGE,
    ),
    orderConfirmationUrl:
      data.sheets.orderConfirmation?.url ||
      data.sheets.orderConfirmation?.spreadsheetId ||
      '',
    orderConfirmationRange: splitA1Range(
      data.sheets.orderConfirmation?.range ?? DEFAULT_ORDER_CONFIRMATION_RANGE,
    ),
    tenderSources: (data.sheets.tenderSources ?? []).map((src, index) => ({
      key: `persisted-${src.id}-${index}`,
      id: src.id,
      isPersisted: true,
      idManuallyEdited: true,
      name: src.name,
      formatPreset: src.formatPreset,
      spreadsheetUrl: src.url || src.spreadsheetId,
      contractsRange: splitA1Range(src.contractsRange),
      itemsRange: splitA1Range(src.itemsRange),
      pinnedToSidebar: Boolean(src.pinnedToSidebar),
    })),
  };
}

export function buildUpdatePayloadFromForm(
  form: SettingsFormState,
):
  | { ok: true; payload: UpdateSheetSettingsPayload }
  | { ok: false; error: string; tab?: SettingsTabKey } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.summaryDate.trim())) {
    return { ok: false, error: 'Ngày tổng hợp phải đúng định dạng YYYY-MM-DD.' };
  }

  const hasRetail = Boolean(form.retailUrl.trim());
  const hasMain = Boolean(form.mainUrl.trim());
  const hasTenders = Boolean(form.tendersUrl.trim());
  const hasChemicalTenders = Boolean(form.chemicalTendersUrl.trim());

  const rangeSpecs = [
    [
      'retailSummary',
      'Kho Lẻ (XNT_KHOLE)',
      form.retailSummary,
      'retail',
      hasRetail,
    ],
    [
      'retailHistory',
      'Kho Lẻ (nhap_su_dung kho le)',
      form.retailHistory,
      'retail',
      hasRetail,
    ],
    ['mainSummary', 'Kho Chính (TongHop)', form.mainSummary, 'main', hasMain],
    ['mainInbound', 'Kho Chính (NhapKho)', form.mainInbound, 'main', hasMain],
    ['mainOutbound', 'Kho Chính (XuatKho)', form.mainOutbound, 'main', hasMain],
    ['mainCatalog', 'Kho Chính (DM_VatTu)', form.mainCatalog, 'main', hasMain],
    [
      'tendersContracts',
      'Thầu (Gói thầu)',
      form.tendersContracts,
      'tenders',
      hasTenders,
    ],
    ['tendersItems', 'Thầu (VTTH)', form.tendersItems, 'tenders', hasTenders],
    [
      'chemicalTendersContracts',
      'Hóa chất XN (Gói thầu)',
      form.chemicalTendersContracts,
      'chemicalTenders',
      hasChemicalTenders,
    ],
    [
      'chemicalTendersItems',
      'Hóa chất XN (HCXN)',
      form.chemicalTendersItems,
      'chemicalTenders',
      hasChemicalTenders,
    ],
  ] as const;

  const normalized: Record<string, string> = {};
  for (const [key, label, parts, tab, hasSpreadsheet] of rangeSpecs) {
    const res = joinAndValidateA1Range(
      label,
      parts,
      hasSpreadsheet ? undefined : { defaultRange: DEFAULT_MODULE_RANGES[key] },
    );
    if (!res.ok) {
      return { ok: false, error: res.error, tab };
    }
    normalized[key] = res.value;
  }

  const deptUsageUrl = form.mainDeptUsageUrl.trim();
  const deptUsageRes = joinAndValidateA1Range(
    'Kho Chính (BC_SU_DUNG_CAC_KHOA_KHO_CHINH)',
    form.mainDeptUsageRange,
    {
      defaultRange: DEFAULT_MAIN_DEPT_USAGE_RANGE,
      anyStartColumn: true,
    },
  );
  if (!deptUsageRes.ok) {
    return { ok: false, error: deptUsageRes.error, tab: 'main' };
  }
  const hasCustomDeptUsage =
    Boolean(deptUsageUrl) ||
    deptUsageRes.value !== DEFAULT_MAIN_DEPT_USAGE_RANGE;

  const tendersInvoiceRes = joinAndValidateA1Range(
    'Thầu (Hóa đơn VT)',
    form.tendersInvoice,
    { defaultRange: DEFAULT_TENDERS_INVOICE_RANGE },
  );
  if (!tendersInvoiceRes.ok) {
    return { ok: false, error: tendersInvoiceRes.error, tab: 'tenders' };
  }

  const chemicalTendersInvoiceRes = joinAndValidateA1Range(
    'Hóa chất XN (Hoá đơn HC)',
    form.chemicalTendersInvoice,
    { defaultRange: DEFAULT_CHEMICAL_TENDERS_INVOICE_RANGE },
  );
  if (!chemicalTendersInvoiceRes.ok) {
    return {
      ok: false,
      error: chemicalTendersInvoiceRes.error,
      tab: 'chemicalTenders',
    };
  }

  const orderConfirmationUrl = form.orderConfirmationUrl.trim();
  const orderConfirmationRes = joinAndValidateA1Range(
    'Xác nhận gọi hàng',
    form.orderConfirmationRange,
    { defaultRange: DEFAULT_ORDER_CONFIRMATION_RANGE },
  );
  if (!orderConfirmationRes.ok) {
    return {
      ok: false,
      error: orderConfirmationRes.error,
      tab: 'orderConfirmation',
    };
  }
  const hasCustomOrderConfirmation =
    Boolean(orderConfirmationUrl) ||
    orderConfirmationRes.value !== DEFAULT_ORDER_CONFIRMATION_RANGE;

  const tenderSourcesPayload: UpdateTenderSourcePayload[] = [];
  const seenSourceIds = new Set<string>();
  for (let i = 0; i < form.tenderSources.length; i += 1) {
    const src = form.tenderSources[i];
    const displayIndex = i + 1;
    const name = src.name.trim();
    if (!name) {
      return {
        ok: false,
        error: `Nguồn thầu mở rộng #${displayIndex}: Tên nguồn không được để trống.`,
        tab: 'tenderSources',
      };
    }

    const id = src.id.trim().toLowerCase();
    if (!SLUG_ID_PATTERN.test(id)) {
      return {
        ok: false,
        error: `Nguồn thầu mở rộng "${name}": Mã định danh (slug) chỉ được chứa a-z, 0-9 và "-".`,
        tab: 'tenderSources',
      };
    }
    if (seenSourceIds.has(id)) {
      return {
        ok: false,
        error: `Nguồn thầu mở rộng: Mã định danh "${id}" bị trùng lặp.`,
        tab: 'tenderSources',
      };
    }
    seenSourceIds.add(id);

    const linkOrId = src.spreadsheetUrl.trim();
    if (!linkOrId) {
      return {
        ok: false,
        error: `Nguồn thầu mở rộng "${name}": Link hoặc ID Google Sheet không được để trống.`,
        tab: 'tenderSources',
      };
    }

    const contractsRes = joinAndValidateA1Range(
      `${name} (Gói thầu)`,
      src.contractsRange,
    );
    if (!contractsRes.ok) {
      return { ok: false, error: contractsRes.error, tab: 'tenderSources' };
    }
    const itemsRes = joinAndValidateA1Range(
      `${name} (Danh mục)`,
      src.itemsRange,
    );
    if (!itemsRes.ok) {
      return { ok: false, error: itemsRes.error, tab: 'tenderSources' };
    }

    tenderSourcesPayload.push({
      id,
      name,
      formatPreset: src.formatPreset,
      spreadsheetLinkOrId: linkOrId,
      contractsRange: contractsRes.value,
      itemsRange: itemsRes.value,
      pinnedToSidebar: src.pinnedToSidebar,
    });
  }

  return {
    ok: true,
    payload: {
      summaryDate: form.summaryDate.trim(),
      sheets: {
        retailWarehouse: {
          spreadsheetLinkOrId: form.retailUrl.trim(),
          summaryRange: normalized.retailSummary,
          historyRange: normalized.retailHistory,
        },
        mainWarehouse: {
          spreadsheetLinkOrId: form.mainUrl.trim(),
          summaryRange: normalized.mainSummary,
          inboundRange: normalized.mainInbound,
          outboundRange: normalized.mainOutbound,
          catalogRange: normalized.mainCatalog,
          ...(hasCustomDeptUsage
            ? {
                ...(deptUsageUrl
                  ? { departmentUsageSpreadsheetLinkOrId: deptUsageUrl }
                  : {}),
                departmentUsageRange: deptUsageRes.value,
              }
            : {}),
        },
        tenders: {
          spreadsheetLinkOrId: form.tendersUrl.trim(),
          contractsRange: normalized.tendersContracts,
          itemsRange: normalized.tendersItems,
          ...(tendersInvoiceRes.value !== DEFAULT_TENDERS_INVOICE_RANGE
            ? { invoiceRange: tendersInvoiceRes.value }
            : {}),
        },
        chemicalTenders: {
          spreadsheetLinkOrId: form.chemicalTendersUrl.trim(),
          contractsRange: normalized.chemicalTendersContracts,
          itemsRange: normalized.chemicalTendersItems,
          ...(chemicalTendersInvoiceRes.value !==
          DEFAULT_CHEMICAL_TENDERS_INVOICE_RANGE
            ? { invoiceRange: chemicalTendersInvoiceRes.value }
            : {}),
        },
        ...(hasCustomOrderConfirmation
          ? {
              orderConfirmation: {
                spreadsheetLinkOrId: orderConfirmationUrl,
                range: orderConfirmationRes.value,
              },
            }
          : {}),
        tenderSources: tenderSourcesPayload,
      },
    },
  };
}
