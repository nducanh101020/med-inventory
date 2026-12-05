import type { ExcelColumn } from '@/lib/excel/export-xlsx';
import { formatVnDate } from '@/lib/formatters/vn-format';
import type { RetailHistoryEntry, RetailNoteBadge } from '@/services/types';

export const RETAIL_NOTE_BADGES: readonly RetailNoteBadge[] = [
  'Da liễu',
  'RHM',
  'TMH',
  'Tủ trực',
];

export const RETAIL_BADGE_META: Record<
  RetailNoteBadge,
  { badgeVariant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
  'Da liễu': { badgeVariant: 'secondary' },
  RHM: { badgeVariant: 'secondary' },
  TMH: { badgeVariant: 'secondary' },
  'Tủ trực': { badgeVariant: 'destructive' },
};

export const RETAIL_HISTORY_EXCEL_COLUMNS: readonly ExcelColumn<RetailHistoryEntry>[] =
  [
    { header: 'STT', kind: 'integer', getValue: (_r, i) => i + 1, minWidth: 6 },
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
    { header: 'ID VT', kind: 'text', getValue: (r) => r.idVt, minWidth: 14 },
    {
      header: 'Khoa / Phòng',
      kind: 'text',
      getValue: (r) => r.department,
      minWidth: 20,
    },
    {
      header: 'SL sử dụng (H)',
      kind: 'integer',
      getValue: (r) => r.issuedQty,
    },
    {
      header: 'SL chưa hoàn (I)',
      kind: 'integer',
      getValue: (r) => r.unreturnedQty,
    },
    { header: 'Đơn giá', kind: 'integer', getValue: (r) => r.unitPriceVnd },
    {
      header: 'Giá trị sử dụng (K)',
      kind: 'integer',
      getValue: (r) => r.usageValueVnd,
    },
    { header: 'Ghi chú', kind: 'text', getValue: (r) => r.note, minWidth: 32 },
    {
      header: 'Nhãn phân loại',
      kind: 'text',
      getValue: (r) => r.noteBadges.join(', '),
      minWidth: 18,
    },
    { header: 'Ma_DMC', kind: 'text', getValue: (r) => r.maDmc, minWidth: 14 },
  ];
