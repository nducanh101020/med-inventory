import type { InventoryColumnDef } from '@/components/shared/inventory-data-table';
import { RightAlignedMonoCell } from '@/components/shared/numeric-cell';
import { Badge } from '@/components/ui/badge';
import type { ExcelColumn } from '@/lib/excel/export-xlsx';
import {
  formatVnCurrency,
  formatVnNumber,
} from '@/lib/formatters/vn-format';
import type { RetailStockItem } from '@/services/types';

export function getRetailSearchableText(item: RetailStockItem): string {
  return `${item.idVt} ${item.name} ${item.category} ${item.unit}`;
}

export function createRetailWarehouseColumns(
  onOpenHistory: (item: RetailStockItem) => void,
): InventoryColumnDef<RetailStockItem>[] {
  return [
    {
      accessorKey: 'idVt',
      header: 'ID VT',
      cell: ({ row }) => (
        <span className="font-mono font-medium tabular-nums">
          {row.original.idVt}
        </span>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Tên vật tư / hóa chất',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => onOpenHistory(row.original)}
          className="max-w-xs text-left font-medium text-primary hover:underline"
        >
          {row.original.name}
        </button>
      ),
    },
    {
      accessorKey: 'unit',
      header: 'ĐVT',
      cell: ({ row }) => row.original.unit || '-',
    },
    {
      accessorKey: 'category',
      header: 'Loại vật tư',
      cell: ({ row }) => <Badge variant="outline">{row.original.category}</Badge>,
    },
    {
      accessorKey: 'unitPriceVnd',
      header: 'Đơn giá',
      cell: ({ row }) => (
        <RightAlignedMonoCell value={formatVnCurrency(row.original.unitPriceVnd)} />
      ),
    },
    {
      accessorKey: 'openingQty',
      header: 'Tồn đầu kỳ',
      cell: ({ row }) => (
        <RightAlignedMonoCell value={formatVnNumber(row.original.openingQty)} />
      ),
    },
    {
      accessorKey: 'inboundQty',
      header: 'Nhập kỳ',
      cell: ({ row }) => (
        <RightAlignedMonoCell value={formatVnNumber(row.original.inboundQty)} />
      ),
    },
    {
      accessorKey: 'totalReturnedQty',
      header: 'Hoàn trả',
      cell: ({ row }) => (
        <RightAlignedMonoCell
          value={formatVnNumber(row.original.totalReturnedQty)}
        />
      ),
    },
    {
      accessorKey: 'retailUsedQty',
      header: 'SL sử dụng',
      cell: ({ row }) => (
        <RightAlignedMonoCell value={formatVnNumber(row.original.retailUsedQty)} />
      ),
    },
    {
      accessorKey: 'totalAmountVnd',
      header: 'Tổng tiền (K)',
      cell: ({ row }) => (
        <RightAlignedMonoCell
          value={formatVnCurrency(row.original.totalAmountVnd)}
        />
      ),
    },
    {
      accessorKey: 'closingQty',
      header: 'Tồn cuối kỳ',
      cell: ({ row }) => (
        <RightAlignedMonoCell value={formatVnNumber(row.original.closingQty)} />
      ),
    },
    {
      accessorKey: 'closingValueVnd',
      header: 'Giá trị tồn cuối',
      cell: ({ row }) => (
        <RightAlignedMonoCell
          value={formatVnCurrency(row.original.closingValueVnd)}
        />
      ),
    },
    {
      accessorKey: 'baselineQty',
      header: 'Tồn gốc KL',
      cell: ({ row }) => (
        <RightAlignedMonoCell value={formatVnNumber(row.original.baselineQty)} />
      ),
    },
  ];
}

export const COMPACT_RETAIL_EXCEL_COLUMNS: readonly ExcelColumn<RetailStockItem>[] =
  [
    {
      header: 'STT',
      kind: 'integer',
      getValue: (r, i) => r.stt ?? i + 1,
      minWidth: 6,
    },
    { header: 'ID VT', kind: 'text', getValue: (r) => r.idVt, minWidth: 14 },
    {
      header: 'Tên vật tư / hóa chất',
      kind: 'text',
      getValue: (r) => r.name,
      minWidth: 30,
    },
    { header: 'ĐVT', kind: 'text', getValue: (r) => r.unit, minWidth: 10 },
    {
      header: 'Loại vật tư',
      kind: 'text',
      getValue: (r) => r.category,
      minWidth: 18,
    },
    { header: 'Đơn giá', kind: 'integer', getValue: (r) => r.unitPriceVnd },
    {
      header: 'SL sử dụng',
      kind: 'integer',
      getValue: (r) => r.retailUsedQty,
    },
    {
      header: 'Tổng tiền (VNĐ)',
      kind: 'integer',
      getValue: (r) => r.totalAmountVnd,
    },
    {
      header: 'Tồn cuối kỳ',
      kind: 'integer',
      getValue: (r) => r.closingQty,
    },
    {
      header: 'Giá trị tồn cuối',
      kind: 'integer',
      getValue: (r) => r.closingValueVnd,
    },
  ];

export function buildMatrixRetailExcelColumns(
  departments: readonly string[],
): readonly ExcelColumn<RetailStockItem>[] {
  const isSummaryRow = (row: RetailStockItem) => row.rowKey === '__TOTAL__';

  return [
    {
      header: 'STT',
      kind: 'integer',
      getValue: (r, i) => (isSummaryRow(r) ? null : (r.stt ?? i + 1)),
      minWidth: 6,
    },
    { header: 'ID VT', kind: 'text', getValue: (r) => r.idVt, minWidth: 14 },
    {
      header: 'Tên vật tư / hóa chất',
      kind: 'text',
      getValue: (r) => r.name,
      minWidth: 30,
    },
    { header: 'ĐVT', kind: 'text', getValue: (r) => r.unit, minWidth: 10 },
    {
      header: 'Loại vật tư',
      kind: 'text',
      getValue: (r) => r.category,
      minWidth: 18,
    },
    { header: 'Đơn giá', kind: 'integer', getValue: (r) => r.unitPriceVnd },
    { header: 'Tồn đầu kỳ', kind: 'integer', getValue: (r) => r.openingQty },
    {
      header: 'Nhập trong kỳ',
      kind: 'integer',
      getValue: (r) => r.inboundQty,
    },
    ...departments.map<ExcelColumn<RetailStockItem>>((dept) => ({
      header: dept,
      kind: 'integer',
      getValue: (r) => r.departments[dept] ?? 0,
      minWidth: 14,
    })),
    {
      header: 'Tổng hoàn trả',
      kind: 'integer',
      getValue: (r) => r.totalReturnedQty,
    },
    {
      header: 'SL sử dụng kho lẻ',
      kind: 'integer',
      getValue: (r) => r.retailUsedQty,
    },
    {
      header: 'Tổng tiền (VNĐ)',
      kind: 'integer',
      getValue: (r) => r.totalAmountVnd,
    },
    {
      header: 'Tồn cuối kỳ',
      kind: 'integer',
      getValue: (r) => r.closingQty,
    },
    {
      header: 'Giá trị tồn cuối',
      kind: 'integer',
      getValue: (r) => r.closingValueVnd,
    },
    { header: 'Tồn gốc KL', kind: 'integer', getValue: (r) => r.baselineQty },
  ];
}

export function buildMatrixRowsWithSummary(
  rows: readonly RetailStockItem[],
  departments: readonly string[],
): RetailStockItem[] {
  const deptSums: Record<string, number> = {};
  for (const dept of departments) {
    deptSums[dept] = 0;
  }

  let totalReturnedQty = 0;
  let retailUsedQty = 0;
  let totalAmountVnd = 0;
  let closingQty = 0;
  let closingValueVnd = 0;

  for (const row of rows) {
    totalReturnedQty += row.totalReturnedQty ?? 0;
    retailUsedQty += row.retailUsedQty ?? 0;
    totalAmountVnd += row.totalAmountVnd ?? 0;
    closingQty += row.closingQty ?? 0;
    closingValueVnd += row.closingValueVnd ?? 0;
    for (const dept of departments) {
      deptSums[dept] = (deptSums[dept] ?? 0) + (row.departments[dept] ?? 0);
    }
  }

  const summaryRow: RetailStockItem = {
    rowKey: '__TOTAL__',
    idVt: '',
    name: 'TỔNG CỘNG TOÀN VIỆN',
    category: '',
    unit: '',
    unitPriceVnd: null,
    openingQty: null,
    inboundQty: null,
    departments: deptSums,
    totalReturnedQty,
    retailUsedQty,
    sheetUsageValueVnd: totalAmountVnd,
    totalAmountVnd,
    closingQty,
    closingValueVnd,
    baselineQty: null,
    stt: null,
  };

  return [...rows, summaryRow];
}
