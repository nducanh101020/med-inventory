import type { InventoryColumnDef } from '@/components/shared/inventory-data-table';
import { Badge } from '@/components/ui/badge';
import type { ExcelColumn } from '@/lib/excel/export-xlsx';
import {
  formatVnCurrency,
  formatVnNumber,
  formatVnPercent,
  percentToExcelRatio,
} from '@/lib/formatters/vn-format';
import type { TenderItem } from '@/services/types';

export type PercentOperator = '>=' | '<=' | '>' | '<' | '=';

function RightAlignedMonoCell({ value }: { value: string }) {
  return (
    <span className="block text-right font-mono tabular-nums">{value}</span>
  );
}

export function getTenderSearchableText(item: TenderItem): string {
  return `${item.code} ${item.partCode} ${item.description} ${item.supplier} ${item.contractNumber}`;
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

export const TENDER_COLUMNS: InventoryColumnDef<TenderItem>[] = [
  {
    accessorKey: 'code',
    header: 'Mã',
    cell: ({ row }) => (
      <span className="font-mono font-medium tabular-nums">
        {row.original.code}
      </span>
    ),
  },
  {
    accessorKey: 'partCode',
    header: 'Phần',
    cell: ({ row }) => <Badge variant="outline">{row.original.partCode}</Badge>,
  },
  {
    accessorKey: 'unit',
    header: 'Đơn vị tính',
    cell: ({ row }) => row.original.unit || '-',
  },
  {
    accessorKey: 'description',
    header: 'Danh mục & Đơn vị cung cấp',
    cell: ({ row }) => (
      <div className="max-w-md space-y-0.5">
        <p className="font-medium text-foreground">{row.original.description}</p>
        <p className="text-xs text-muted-foreground">
          {row.original.supplier}
          {row.original.contractNumber
            ? ` · HĐ ${row.original.contractNumber}`
            : ''}
        </p>
      </div>
    ),
  },
  {
    accessorKey: 'unitPriceVnd',
    header: 'Đơn giá',
    cell: ({ row }) => (
      <RightAlignedMonoCell value={formatVnCurrency(row.original.unitPriceVnd)} />
    ),
  },
  {
    accessorKey: 'awardedQty',
    header: 'SL trúng thầu',
    cell: ({ row }) => (
      <RightAlignedMonoCell value={formatVnNumber(row.original.awardedQty)} />
    ),
  },
  {
    accessorKey: 'extraOptionQty',
    header: 'Mua thêm',
    cell: ({ row }) => (
      <RightAlignedMonoCell value={formatVnNumber(row.original.extraOptionQty)} />
    ),
  },
  {
    accessorKey: 'calledQty',
    header: 'Gọi hàng',
    cell: ({ row }) => (
      <RightAlignedMonoCell value={formatVnNumber(row.original.calledQty)} />
    ),
  },
  {
    accessorKey: 'executedQty',
    header: 'Đã thực hiện',
    cell: ({ row }) => (
      <RightAlignedMonoCell value={formatVnNumber(row.original.executedQty)} />
    ),
  },
  {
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
  },
  {
    accessorKey: 'remainingQty',
    header: 'Còn lại thầu',
    cell: ({ row }) => (
      <RightAlignedMonoCell value={formatVnNumber(row.original.remainingQty)} />
    ),
  },
  {
    accessorKey: 'exhaustionAlertStatus',
    header: 'Cảnh báo hết thầu',
    cell: ({ row }) => {
      const hasFormulaWarning =
        row.original.awardedQty === null || row.original.remainingQty === null;
      return (
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary" className="text-muted-foreground">
            Chưa liên kết (UNLINKED)
          </Badge>
          {hasFormulaWarning ? (
            <Badge variant="destructive">Lỗi / thiếu số liệu</Badge>
          ) : null}
        </div>
      );
    },
  },
];

export const SLIM_CATALOG_EXCEL_COLUMNS: readonly ExcelColumn<TenderItem>[] = [
  { header: 'STT', kind: 'integer', getValue: (_row, idx) => idx + 1, minWidth: 6 },
  { header: 'Mã', kind: 'text', getValue: (row) => row.code, minWidth: 12 },
  { header: 'Đơn vị tính', kind: 'text', getValue: (row) => row.unit, minWidth: 14 },
  {
    header: 'Danh mục và đơn vị cung cấp',
    kind: 'text',
    getValue: (row) =>
      row.supplier ? `${row.description} - ${row.supplier}` : row.description,
    minWidth: 32,
  },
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
  {
    header: 'Cảnh báo hết thầu',
    kind: 'text',
    getValue: () => 'Chưa liên kết (UNLINKED)',
  },
];

export function buildExportDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}
