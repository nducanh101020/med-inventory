import {
  EXPIRY_ALERT_META,
  formatExpiryBadgeText,
} from '@/components/main-warehouse/main-history-config';
import type { InventoryColumnDef } from '@/components/shared/inventory-data-table';
import { RightAlignedMonoCell } from '@/components/shared/numeric-cell';
import { Badge } from '@/components/ui/badge';
import type { ExcelColumn } from '@/lib/excel/export-xlsx';
import {
  formatVnCurrency,
  formatVnNumber,
} from '@/lib/formatters/vn-format';
import type {
  MainMonthlyDepartmentDetailRow,
  MainMonthlyDepartmentSummaryRow,
  MainStockStatus,
  MainWarehouseItem,
} from '@/services/types';

export { EXPIRY_ALERT_META, formatExpiryBadgeText };

export type MainSortOption =
  | 'default'
  | 'expiry-asc'
  | 'closing-asc'
  | 'value-desc';

export const STOCK_STATUS_META: Record<
  MainStockStatus,
  { label: string; badgeVariant: 'destructive' | 'secondary' | 'outline' }
> = {
  OUT_OF_STOCK: { label: 'Hết hàng', badgeVariant: 'destructive' },
  LOW_STOCK: { label: 'Tồn thấp', badgeVariant: 'secondary' },
  OK: { label: 'Đủ tồn', badgeVariant: 'outline' },
};

export function getMainSearchableText(item: MainWarehouseItem): string {
  return `${item.maVt} ${item.tenDungChung} ${item.tenThuongMai} ${item.contractNumber} ${item.category}`;
}

export function sortMainItems(
  items: MainWarehouseItem[],
  sortOption: MainSortOption,
): MainWarehouseItem[] {
  if (sortOption === 'default') {
    return items;
  }
  const copy = [...items];
  if (sortOption === 'expiry-asc') {
    return copy.sort((a, b) => {
      const aDays =
        a.expiryAlertStatus === 'NONE_LONG_TERM' || a.daysUntilExpiry === null
          ? Number.POSITIVE_INFINITY
          : a.daysUntilExpiry;
      const bDays =
        b.expiryAlertStatus === 'NONE_LONG_TERM' || b.daysUntilExpiry === null
          ? Number.POSITIVE_INFINITY
          : b.daysUntilExpiry;
      return aDays - bDays;
    });
  }
  if (sortOption === 'closing-asc') {
    return copy.sort(
      (a, b) =>
        (a.closingQty ?? Number.POSITIVE_INFINITY) -
        (b.closingQty ?? Number.POSITIVE_INFINITY),
    );
  }
  return copy.sort(
    (a, b) => (b.closingValueVnd ?? 0) - (a.closingValueVnd ?? 0),
  );
}

export function createMainWarehouseColumns(
  onOpenHistory: (item: MainWarehouseItem) => void,
): InventoryColumnDef<MainWarehouseItem>[] {
  return [
    {
      accessorKey: 'maVt',
      header: 'Mã VT',
      cell: ({ row }) => (
        <span className="font-mono font-medium tabular-nums">
          {row.original.maVt}
        </span>
      ),
    },
    {
      accessorKey: 'tenDungChung',
      header: 'Tên dùng chung',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => onOpenHistory(row.original)}
          className="min-w-52 max-w-xs text-left font-medium whitespace-normal break-words text-primary hover:underline"
        >
          {row.original.tenDungChung}
        </button>
      ),
    },
    {
      accessorKey: 'tenThuongMai',
      header: 'Tên thương mại',
      cell: ({ row }) => (
        <div className="min-w-36 max-w-56 whitespace-normal break-words text-muted-foreground">
          {row.original.tenThuongMai || '-'}
        </div>
      ),
    },
    {
      accessorKey: 'specification',
      header: 'Quy cách',
      cell: ({ row }) => (
        <div className="min-w-28 max-w-48 whitespace-normal break-words">
          {row.original.specification || '-'}
        </div>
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
      cell: ({ row }) =>
        row.original.category ? (
          <Badge variant="outline">{row.original.category}</Badge>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      accessorKey: 'openingQty',
      header: 'Tồn đầu',
      cell: ({ row }) => (
        <RightAlignedMonoCell value={formatVnNumber(row.original.openingQty)} />
      ),
    },
    {
      accessorKey: 'inboundQty',
      header: 'Nhập',
      cell: ({ row }) => (
        <RightAlignedMonoCell value={formatVnNumber(row.original.inboundQty)} />
      ),
    },
    {
      accessorKey: 'outboundQty',
      header: 'Xuất',
      cell: ({ row }) => (
        <RightAlignedMonoCell value={formatVnNumber(row.original.outboundQty)} />
      ),
    },
    {
      accessorKey: 'closingQty',
      header: 'Tồn cuối',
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
      accessorKey: 'contractNumber',
      header: 'Số hợp đồng',
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.contractNumber || '-'}
        </span>
      ),
    },
    {
      accessorKey: 'expiryAlertStatus',
      header: 'Cảnh báo date',
      cell: ({ row }) => {
        const meta = EXPIRY_ALERT_META[row.original.expiryAlertStatus];
        return (
          <Badge variant={meta.badgeVariant} className="whitespace-nowrap">
            {formatExpiryBadgeText(row.original)}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'stockStatus',
      header: 'Trạng thái Tồn kho',
      cell: ({ row }) => {
        const meta = STOCK_STATUS_META[row.original.stockStatus];
        return (
          <Badge variant={meta.badgeVariant} className="whitespace-nowrap">
            {meta.label}
          </Badge>
        );
      },
    },
  ];
}

export const MAIN_WAREHOUSE_EXCEL_COLUMNS: readonly ExcelColumn<MainWarehouseItem>[] =
  [
    { header: 'STT', kind: 'integer', getValue: (_r, i) => i + 1, minWidth: 6 },
    { header: 'Mã VT', kind: 'text', getValue: (r) => r.maVt, minWidth: 14 },
    {
      header: 'Tên dùng chung',
      kind: 'text',
      getValue: (r) => r.tenDungChung,
      minWidth: 28,
    },
    {
      header: 'Tên thương mại',
      kind: 'text',
      getValue: (r) => r.tenThuongMai,
      minWidth: 22,
    },
    {
      header: 'Quy cách',
      kind: 'text',
      getValue: (r) => r.specification,
      minWidth: 14,
    },
    { header: 'ĐVT', kind: 'text', getValue: (r) => r.unit, minWidth: 10 },
    {
      header: 'Loại vật tư',
      kind: 'text',
      getValue: (r) => r.category || '-',
      minWidth: 18,
    },
    { header: 'Tồn đầu', kind: 'integer', getValue: (r) => r.openingQty },
    { header: 'Nhập', kind: 'integer', getValue: (r) => r.inboundQty },
    { header: 'Xuất', kind: 'integer', getValue: (r) => r.outboundQty },
    { header: 'Tồn cuối', kind: 'integer', getValue: (r) => r.closingQty },
    {
      header: 'Giá trị tồn cuối',
      kind: 'integer',
      getValue: (r) => r.closingValueVnd,
    },
    {
      header: 'Số hợp đồng',
      kind: 'text',
      getValue: (r) => r.contractNumber,
      minWidth: 16,
    },
    {
      header: 'Cảnh báo date',
      kind: 'text',
      getValue: (r) => formatExpiryBadgeText(r),
      minWidth: 28,
    },
    {
      header: 'Trạng thái Tồn kho',
      kind: 'text',
      getValue: (r) => STOCK_STATUS_META[r.stockStatus].label,
      minWidth: 16,
    },
  ];

export const MONTHLY_DEPT_SUMMARY_EXCEL_COLUMNS: readonly ExcelColumn<MainMonthlyDepartmentSummaryRow>[] =
  [
    { header: 'STT', kind: 'integer', getValue: (_r, i) => i + 1, minWidth: 6 },
    {
      header: 'Khoa / Phòng',
      kind: 'text',
      getValue: (r) => r.department,
      minWidth: 28,
    },
    {
      header: 'Số danh mục',
      kind: 'integer',
      getValue: (r) => r.distinctItemCount,
      minWidth: 14,
    },
    {
      header: 'Số lượt xuất',
      kind: 'integer',
      getValue: (r) => r.dispatchCount,
      minWidth: 14,
    },
    {
      header: 'Tổng SL sử dụng',
      kind: 'integer',
      getValue: (r) => r.totalQty,
      minWidth: 16,
    },
    {
      header: 'Giá trị sử dụng (VNĐ)',
      kind: 'integer',
      getValue: (r) => r.totalValueVnd,
      minWidth: 20,
    },
    {
      header: 'Tỷ trọng',
      kind: 'percent',
      getValue: (r) => r.sharePercent / 100,
      minWidth: 12,
    },
  ];

export const MONTHLY_DEPT_DETAIL_EXCEL_COLUMNS: readonly ExcelColumn<MainMonthlyDepartmentDetailRow>[] =
  [
    { header: 'STT', kind: 'integer', getValue: (_r, i) => i + 1, minWidth: 6 },
    {
      header: 'Khoa / Phòng',
      kind: 'text',
      getValue: (r) => r.department,
      minWidth: 26,
    },
    { header: 'Mã VT', kind: 'text', getValue: (r) => r.maVt, minWidth: 14 },
    {
      header: 'Tên vật tư / hóa chất',
      kind: 'text',
      getValue: (r) => r.itemName,
      minWidth: 30,
    },
    { header: 'ĐVT', kind: 'text', getValue: (r) => r.unit, minWidth: 10 },
    {
      header: 'Loại vật tư',
      kind: 'text',
      getValue: (r) => r.category || '-',
      minWidth: 18,
    },
    {
      header: 'Tổng SL sử dụng',
      kind: 'integer',
      getValue: (r) => r.totalQty,
      minWidth: 16,
    },
    {
      header: 'Giá trị sử dụng (VNĐ)',
      kind: 'integer',
      getValue: (r) => r.totalValueVnd,
      minWidth: 20,
    },
  ];
