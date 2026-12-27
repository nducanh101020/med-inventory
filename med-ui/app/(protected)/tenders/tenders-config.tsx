import { createContext, useContext } from 'react';
import type { InventoryColumnDef } from '@/components/shared/inventory-data-table';
import { RightAlignedMonoCell } from '@/components/shared/numeric-cell';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { ExcelColumn } from '@/lib/excel/export-xlsx';
import {
  formatVnCurrency,
  formatVnNumber,
  formatVnPercent,
  percentToExcelRatio,
} from '@/lib/formatters/vn-format';
import type { TenderItem } from '@/services/types';

export type PercentOperator = '>=' | '<=' | '>' | '<' | '=';

export type TenderSelectableItem = TenderItem & {
  rowKey: string;
};

export type ProposedTenderExportRow = TenderSelectableItem & {
  proposedQty: number;
};

export type ConfirmedTenderExportRow = ProposedTenderExportRow & {
  orderCode: string;
};

export function clampProposedQty(
  rawValue: string,
  remainingQty: number | null,
): { value: number | ''; clamped: boolean; maxRemaining: number } {
  const maxRemaining =
    remainingQty !== null && remainingQty > 0 ? remainingQty : 0;
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { value: '', clamped: false, maxRemaining };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { value: 0, clamped: true, maxRemaining };
  }
  if (parsed > maxRemaining) {
    return { value: maxRemaining, clamped: true, maxRemaining };
  }
  return { value: parsed, clamped: false, maxRemaining };
}

export interface TenderSelectionContextValue {
  selectedKeys: ReadonlySet<string>;
  proposedQtyByKey: Readonly<Record<string, number | ''>>;
  clampedWarningByKey: Readonly<Record<string, boolean>>;
  allVisibleSelected: boolean;
  onToggleAllVisible: (checked: boolean) => void;
  onToggleRow: (rowKey: string, checked: boolean) => void;
  onProposedQtyChange: (row: TenderSelectableItem, rawValue: string) => void;
}

export const TenderSelectionContext =
  createContext<TenderSelectionContextValue>({
    selectedKeys: new Set(),
    proposedQtyByKey: {},
    clampedWarningByKey: {},
    allVisibleSelected: false,
    onToggleAllVisible: () => {},
    onToggleRow: () => {},
    onProposedQtyChange: () => {},
  });

function SelectAllHeader() {
  const { allVisibleSelected, onToggleAllVisible } = useContext(
    TenderSelectionContext,
  );
  return (
    <input
      type="checkbox"
      aria-label="Chọn tất cả danh mục hiển thị"
      checked={allVisibleSelected}
      onChange={(event) => onToggleAllVisible(event.target.checked)}
      className="size-4 cursor-pointer accent-primary"
    />
  );
}

function SelectRowCell({ row }: { row: TenderSelectableItem }) {
  const { selectedKeys, onToggleRow } = useContext(TenderSelectionContext);
  return (
    <input
      type="checkbox"
      aria-label={`Chọn ${row.code}`}
      checked={selectedKeys.has(row.rowKey)}
      onChange={(event) => onToggleRow(row.rowKey, event.target.checked)}
      className="size-4 cursor-pointer accent-primary"
    />
  );
}

function ProposedQtyCell({ row }: { row: TenderSelectableItem }) {
  const { proposedQtyByKey, clampedWarningByKey, onProposedQtyChange } =
    useContext(TenderSelectionContext);
  const maxRemaining =
    row.remainingQty !== null && row.remainingQty > 0 ? row.remainingQty : 0;
  const currentValue = proposedQtyByKey[row.rowKey] ?? '';
  const isClamped = Boolean(clampedWarningByKey[row.rowKey]);

  return (
    <div className="flex flex-col items-end gap-0.5">
      <Input
        type="number"
        min={0}
        max={maxRemaining}
        step="any"
        disabled={maxRemaining <= 0}
        aria-label={`Số lượng đề xuất ${row.code}`}
        placeholder={maxRemaining <= 0 ? 'Hết' : '0'}
        value={currentValue}
        onChange={(event) => onProposedQtyChange(row, event.target.value)}
        className="h-7 w-24 text-right font-mono text-xs tabular-nums"
      />
      {isClamped ? (
        <span className="text-[11px] text-destructive">
          Tối đa {formatVnNumber(maxRemaining)}
        </span>
      ) : null}
    </div>
  );
}

export function getTenderSearchableText(item: TenderItem): string {
  return `${item.code} ${item.partCode} ${item.description} ${item.tradeName ?? ''} ${item.supplier} ${item.contractNumber}`;
}

export function matchesPercentFilter(
  percent: number | null,
  operator: PercentOperator,
  thresholdRaw: string,
): boolean {
  const trimmed = thresholdRaw.trim();
  if (!trimmed) {
    return true;
  }
  const threshold = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(threshold)) {
    return true;
  }
  if (percent === null) {
    return false;
  }
  if (operator === '=') return Math.abs(percent - threshold) < 0.01;
  if (operator === '>=') return percent >= threshold;
  if (operator === '<=') return percent <= threshold;
  if (operator === '>') return percent > threshold;
  return percent < threshold;
}

const CODE_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'code',
  header: 'Mã',
  cell: ({ row }) => (
    <span className="font-mono font-medium tabular-nums">
      {row.original.code}
    </span>
  ),
};

const PART_CODE_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'partCode',
  header: 'Phần',
  cell: ({ row }) => <Badge variant="outline">{row.original.partCode}</Badge>,
};

const UNIT_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'unit',
  header: 'Đơn vị tính',
  cell: ({ row }) => row.original.unit || '-',
};

const DESCRIPTION_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'description',
  header: 'Danh mục & Đơn vị cung cấp',
  cell: ({ row }) => (
    <div className="flex min-w-64 max-w-md flex-col gap-0.5 whitespace-normal break-words">
      <p className="font-medium text-foreground">{row.original.description}</p>
      <p className="text-xs text-muted-foreground">
        {row.original.supplier}
        {row.original.contractNumber
          ? ` · HĐ ${row.original.contractNumber}`
          : ''}
      </p>
    </div>
  ),
};

const UNIT_PRICE_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'unitPriceVnd',
  header: 'Đơn giá',
  cell: ({ row }) => (
    <RightAlignedMonoCell value={formatVnCurrency(row.original.unitPriceVnd)} />
  ),
};

const AWARDED_QTY_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'awardedQty',
  header: 'SL trúng thầu',
  cell: ({ row }) => (
    <RightAlignedMonoCell value={formatVnNumber(row.original.awardedQty)} />
  ),
};

const EXECUTED_QTY_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'executedQty',
  header: 'Đã thực hiện',
  cell: ({ row }) => (
    <RightAlignedMonoCell value={formatVnNumber(row.original.executedQty)} />
  ),
};

const EXECUTED_PERCENT_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'executedPercent',
  header: '% đã thực hiện',
  cell: ({ row }) => {
    const pct = row.original.executedPercent;
    const barWidth =
      pct !== null ? Math.min(100, Math.max(0, Math.round(pct))) : 0;
    return (
      <div className="flex min-w-24 flex-col gap-1">
        <span className="text-right font-mono text-xs tabular-nums">
          {formatVnPercent(pct)}
        </span>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${barWidth}%` }}
          />
        </div>
      </div>
    );
  },
};

const REMAINING_QTY_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'remainingQty',
  header: 'Còn lại thầu',
  cell: ({ row }) => {
    const hasFormulaWarning =
      row.original.awardedQty === null || row.original.remainingQty === null;
    return (
      <div className="flex flex-col items-end gap-1">
        <RightAlignedMonoCell value={formatVnNumber(row.original.remainingQty)} />
        {hasFormulaWarning ? (
          <Badge variant="destructive">Lỗi / thiếu số liệu</Badge>
        ) : null}
      </div>
    );
  },
};

export const TENDER_COLUMNS: InventoryColumnDef<TenderSelectableItem>[] = [
  CODE_COLUMN,
  PART_CODE_COLUMN,
  UNIT_COLUMN,
  DESCRIPTION_COLUMN,
  UNIT_PRICE_COLUMN,
  AWARDED_QTY_COLUMN,
  EXECUTED_QTY_COLUMN,
  EXECUTED_PERCENT_COLUMN,
  REMAINING_QTY_COLUMN,
];

const SELECT_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  id: 'select',
  header: () => <SelectAllHeader />,
  cell: ({ row }) => <SelectRowCell row={row.original} />,
};

const PROPOSED_QTY_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  id: 'proposedQty',
  header: 'SL đề xuất',
  cell: ({ row }) => <ProposedQtyCell row={row.original} />,
};

const TRADE_NAME_COLUMN: InventoryColumnDef<TenderSelectableItem> = {
  accessorKey: 'tradeName',
  header: 'Tên thương mại',
  cell: ({ row }) => (
    <div className="min-w-44 max-w-xs whitespace-normal break-words text-muted-foreground">
      {row.original.tradeName || '-'}
    </div>
  ),
};

export const TENDER_CHECKLIST_COLUMNS: InventoryColumnDef<TenderSelectableItem>[] = [
  SELECT_COLUMN,
  ...TENDER_COLUMNS,
  PROPOSED_QTY_COLUMN,
];

/**
 * HCXN xếp "Đơn vị tính" ngay sau 2 cột tên (Danh mục & Đơn vị cung cấp,
 * Tên thương mại) để gom thông tin định danh vật tư lại cạnh nhau.
 */
export const CHEMICAL_TENDER_CHECKLIST_COLUMNS: InventoryColumnDef<TenderSelectableItem>[] =
  [
    SELECT_COLUMN,
    CODE_COLUMN,
    PART_CODE_COLUMN,
    DESCRIPTION_COLUMN,
    TRADE_NAME_COLUMN,
    UNIT_COLUMN,
    UNIT_PRICE_COLUMN,
    AWARDED_QTY_COLUMN,
    EXECUTED_QTY_COLUMN,
    EXECUTED_PERCENT_COLUMN,
    REMAINING_QTY_COLUMN,
    PROPOSED_QTY_COLUMN,
  ];

const STT_EXCEL_COLUMN: ExcelColumn<TenderItem> = {
  header: 'STT',
  kind: 'integer',
  getValue: (_row, idx) => idx + 1,
  minWidth: 6,
};

const CODE_EXCEL_COLUMN: ExcelColumn<TenderItem> = {
  header: 'Mã',
  kind: 'text',
  getValue: (row) => row.code,
  minWidth: 12,
};

const PART_CODE_EXCEL_COLUMN: ExcelColumn<TenderItem> = {
  header: 'Phần',
  kind: 'text',
  getValue: (row) => row.partCode,
  minWidth: 10,
};

const UNIT_EXCEL_COLUMN: ExcelColumn<TenderItem> = {
  header: 'Đơn vị tính',
  kind: 'text',
  getValue: (row) => row.unit,
  minWidth: 14,
};

const DESCRIPTION_EXCEL_COLUMN: ExcelColumn<TenderItem> = {
  header: 'Danh mục và đơn vị cung cấp',
  kind: 'text',
  getValue: (row) =>
    row.supplier ? `${row.description} - ${row.supplier}` : row.description,
  minWidth: 32,
};

const TRADE_NAME_EXCEL_COLUMN: ExcelColumn<TenderItem> = {
  header: 'Tên thương mại',
  kind: 'text',
  getValue: (row) => row.tradeName ?? '',
  minWidth: 32,
};

export const SLIM_CATALOG_EXCEL_COLUMNS: readonly ExcelColumn<TenderItem>[] = [
  STT_EXCEL_COLUMN,
  CODE_EXCEL_COLUMN,
  UNIT_EXCEL_COLUMN,
  DESCRIPTION_EXCEL_COLUMN,
];

/**
 * HCXN đặt "Đơn vị tính" sau 2 cột tên (Danh mục và đơn vị cung cấp,
 * Tên thương mại) — khớp với thứ tự cột trên bảng UI.
 */
export const SLIM_CHEMICAL_CATALOG_EXCEL_COLUMNS: readonly ExcelColumn<TenderItem>[] =
  [
    STT_EXCEL_COLUMN,
    CODE_EXCEL_COLUMN,
    DESCRIPTION_EXCEL_COLUMN,
    TRADE_NAME_EXCEL_COLUMN,
    UNIT_EXCEL_COLUMN,
  ];

export const FULL_TENDERS_EXCEL_COLUMNS: readonly ExcelColumn<TenderItem>[] = [
  ...SLIM_CATALOG_EXCEL_COLUMNS,
  {
    header: 'Số lượng trúng thầu',
    kind: 'integer',
    getValue: (row) => row.awardedQty,
  },
  {
    header: '% đã thực hiện',
    kind: 'percent',
    getValue: (row) => percentToExcelRatio(row.executedPercent),
  },
  {
    header: 'Còn lại thầu',
    kind: 'integer',
    getValue: (row) => row.remainingQty,
  },
];

export const FULL_CHEMICAL_TENDERS_EXCEL_COLUMNS: readonly ExcelColumn<TenderItem>[] =
  [
    ...SLIM_CHEMICAL_CATALOG_EXCEL_COLUMNS,
    {
      header: 'Số lượng trúng thầu',
      kind: 'integer',
      getValue: (row) => row.awardedQty,
    },
    {
      header: '% đã sử dụng',
      kind: 'percent',
      getValue: (row) => percentToExcelRatio(row.executedPercent),
    },
    {
      header: 'Còn lại',
      kind: 'integer',
      getValue: (row) => row.remainingQty,
    },
    {
      header: 'Lot / Date',
      kind: 'text',
      getValue: () => '',
      minWidth: 20,
    },
  ];

export const PROPOSED_TENDERS_EXCEL_COLUMNS: readonly ExcelColumn<ProposedTenderExportRow>[] =
  [
    STT_EXCEL_COLUMN,
    CODE_EXCEL_COLUMN,
    PART_CODE_EXCEL_COLUMN,
    UNIT_EXCEL_COLUMN,
    DESCRIPTION_EXCEL_COLUMN,
    {
      header: 'Đơn giá',
      kind: 'integer',
      getValue: (row) => row.unitPriceVnd,
    },
    {
      header: 'Còn lại thầu',
      kind: 'integer',
      getValue: (row) => row.remainingQty,
    },
    {
      header: 'Số lượng đề xuất',
      kind: 'integer',
      getValue: (row) => row.proposedQty,
    },
    {
      header: 'Thành tiền đề xuất',
      kind: 'integer',
      getValue: (row) => (row.unitPriceVnd ?? 0) * row.proposedQty,
    },
  ];

export const PROPOSED_CHEMICAL_TENDERS_EXCEL_COLUMNS: readonly ExcelColumn<ProposedTenderExportRow>[] =
  [
    STT_EXCEL_COLUMN,
    CODE_EXCEL_COLUMN,
    PART_CODE_EXCEL_COLUMN,
    DESCRIPTION_EXCEL_COLUMN,
    TRADE_NAME_EXCEL_COLUMN,
    UNIT_EXCEL_COLUMN,
    {
      header: 'Đơn giá',
      kind: 'integer',
      getValue: (row) => row.unitPriceVnd,
    },
    {
      header: 'Còn lại thầu',
      kind: 'integer',
      getValue: (row) => row.remainingQty,
    },
    {
      header: 'Số lượng đề xuất',
      kind: 'integer',
      getValue: (row) => row.proposedQty,
    },
    {
      header: 'Thành tiền đề xuất',
      kind: 'integer',
      getValue: (row) => (row.unitPriceVnd ?? 0) * row.proposedQty,
    },
    {
      header: 'Lot / Date',
      kind: 'text',
      getValue: () => '',
      minWidth: 20,
    },
  ];

const ORDER_CODE_EXCEL_COLUMN: ExcelColumn<ConfirmedTenderExportRow> = {
  header: 'Mã phiếu',
  kind: 'text',
  getValue: (row) => row.orderCode,
  minWidth: 18,
};

export const CONFIRMED_TENDERS_EXCEL_COLUMNS: readonly ExcelColumn<ConfirmedTenderExportRow>[] =
  [ORDER_CODE_EXCEL_COLUMN, ...PROPOSED_TENDERS_EXCEL_COLUMNS];

export const CONFIRMED_CHEMICAL_TENDERS_EXCEL_COLUMNS: readonly ExcelColumn<ConfirmedTenderExportRow>[] =
  [ORDER_CODE_EXCEL_COLUMN, ...PROPOSED_CHEMICAL_TENDERS_EXCEL_COLUMNS];
