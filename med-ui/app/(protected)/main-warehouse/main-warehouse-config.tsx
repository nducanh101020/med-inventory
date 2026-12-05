import type { InventoryColumnDef } from '@/components/shared/inventory-data-table';
import { RightAlignedMonoCell } from '@/components/shared/numeric-cell';
import { Badge } from '@/components/ui/badge';
import type { ExcelColumn } from '@/lib/excel/export-xlsx';
import {
  formatVnCurrency,
  formatVnDate,
  formatVnNumber,
} from '@/lib/formatters/vn-format';
import type {
  ExpiryAlertStatus,
  MainInboundReceipt,
  MainOutboundDispatch,
  MainStockStatus,
  MainWarehouseItem,
} from '@/services/types';

export type MainSortOption =
  | 'default'
  | 'expiry-asc'
  | 'closing-asc'
  | 'value-desc';

export const EXPIRY_ALERT_META: Record<
  ExpiryAlertStatus,
  { label: string; badgeVariant: 'destructive' | 'secondary' | 'outline' }
> = {
  EXPIRED: { label: 'Đã hết hạn', badgeVariant: 'destructive' },
  CRITICAL_3M: { label: 'Cận date ≤ 3 tháng', badgeVariant: 'destructive' },
  WARNING_6M: { label: 'Sắp hết hạn 3–6 tháng', badgeVariant: 'secondary' },
  OK: { label: 'Còn hạn', badgeVariant: 'outline' },
  NONE_LONG_TERM: {
    label: 'Không áp dụng / Dài hạn',
    badgeVariant: 'outline',
  },
};

export const STOCK_STATUS_META: Record<
  MainStockStatus,
  { label: string; badgeVariant: 'destructive' | 'secondary' | 'outline' }
> = {
  OUT_OF_STOCK: { label: 'Hết hàng', badgeVariant: 'destructive' },
  LOW_STOCK: { label: 'Tồn thấp', badgeVariant: 'secondary' },
  OK: { label: 'Đủ tồn', badgeVariant: 'outline' },
};

export function formatExpiryBadgeText(item: MainWarehouseItem): string {
  const baseLabel = EXPIRY_ALERT_META[item.expiryAlertStatus].label;
  if (
    item.expiryAlertStatus === 'NONE_LONG_TERM' ||
    !item.nearestInboundExpiry
  ) {
    return baseLabel;
  }
  const formattedDate = formatVnDate(item.nearestInboundExpiry);
  if (item.daysUntilExpiry === null) {
    return `${baseLabel} (${formattedDate})`;
  }
  const shortPrefix =
    item.expiryAlertStatus === 'CRITICAL_3M'
      ? 'Cận date'
      : item.expiryAlertStatus === 'WARNING_6M'
        ? 'Sắp hết hạn'
        : baseLabel;
  return item.daysUntilExpiry <= 0
    ? `${shortPrefix} (${formattedDate})`
    : `${shortPrefix} (${formattedDate} - còn ${item.daysUntilExpiry} ngày)`;
}

export function getMainSearchableText(item: MainWarehouseItem): string {
  return `${item.maVt} ${item.tenDungChung} ${item.tenThuongMai} ${item.specification} ${item.contractNumber}`;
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
          className="max-w-xs text-left font-medium text-primary hover:underline"
        >
          {row.original.tenDungChung}
        </button>
      ),
    },
    {
      accessorKey: 'tenThuongMai',
      header: 'Tên thương mại',
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.tenThuongMai || '-'}
        </span>
      ),
    },
    {
      accessorKey: 'specification',
      header: 'Quy cách',
      cell: ({ row }) => row.original.specification || '-',
    },
    {
      accessorKey: 'unit',
      header: 'ĐVT',
      cell: ({ row }) => row.original.unit || '-',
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

export const INBOUND_EXCEL_COLUMNS: readonly ExcelColumn<MainInboundReceipt>[] =
  [
    { header: 'STT', kind: 'integer', getValue: (_r, i) => i + 1, minWidth: 6 },
    { header: 'Mã VT', kind: 'text', getValue: (r) => r.maVt, minWidth: 14 },
    {
      header: 'Ngày nhập',
      kind: 'text',
      getValue: (r) => (r.date ? formatVnDate(r.date) : r.rawDate),
      minWidth: 14,
    },
    {
      header: 'Số hóa đơn',
      kind: 'text',
      getValue: (r) => r.invoiceNo,
      minWidth: 14,
    },
    {
      header: 'Số chứng từ',
      kind: 'text',
      getValue: (r) => r.voucherNo,
      minWidth: 14,
    },
    {
      header: 'Lô date',
      kind: 'text',
      getValue: (r) => r.lotNumber,
      minWidth: 16,
    },
    {
      header: 'Hạn sử dụng',
      kind: 'text',
      getValue: (r) =>
        r.expiryDate ? formatVnDate(r.expiryDate) : r.rawExpiryDate,
      minWidth: 14,
    },
    { header: 'Số lượng', kind: 'integer', getValue: (r) => r.quantity },
    { header: 'ĐVT', kind: 'text', getValue: (r) => r.unit, minWidth: 10 },
    { header: 'Đơn giá', kind: 'integer', getValue: (r) => r.unitPriceVnd },
    { header: 'Thành tiền', kind: 'integer', getValue: (r) => r.totalValueVnd },
  ];

export const OUTBOUND_EXCEL_COLUMNS: readonly ExcelColumn<MainOutboundDispatch>[] =
  [
    { header: 'STT', kind: 'integer', getValue: (_r, i) => i + 1, minWidth: 6 },
    { header: 'Mã VT', kind: 'text', getValue: (r) => r.maVt, minWidth: 14 },
    {
      header: 'Ngày sử dụng',
      kind: 'text',
      getValue: (r) => (r.date ? formatVnDate(r.date) : r.rawDate),
      minWidth: 14,
    },
    {
      header: 'Số phiếu',
      kind: 'text',
      getValue: (r) => r.voucherNo,
      minWidth: 14,
    },
    {
      header: 'Khoa phòng',
      kind: 'text',
      getValue: (r) => r.department,
      minWidth: 22,
    },
    { header: 'ĐVT', kind: 'text', getValue: (r) => r.unit, minWidth: 10 },
    {
      header: 'Số lượng sử dụng',
      kind: 'integer',
      getValue: (r) => r.quantity,
    },
    { header: 'Đơn giá', kind: 'integer', getValue: (r) => r.unitPriceVnd },
    {
      header: 'Giá trị sử dụng',
      kind: 'integer',
      getValue: (r) => r.totalValueVnd,
    },
    { header: 'Ghi chú', kind: 'text', getValue: (r) => r.note, minWidth: 24 },
  ];
