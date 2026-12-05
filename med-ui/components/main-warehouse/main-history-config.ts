import type { ExcelColumn } from '@/lib/excel/export-xlsx';
import { formatVnDate } from '@/lib/formatters/vn-format';
import type {
  ExpiryAlertStatus,
  MainInboundReceipt,
  MainOutboundDispatch,
  MainWarehouseItem,
} from '@/services/types';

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
