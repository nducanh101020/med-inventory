export const TENDERS_CONTRACTS_RANGE = 'Thông tin gói thầu!A1:S';
export const TENDERS_ITEMS_RANGE = 'Ban nhap thong tin VTTH!A1:N';
export const TENDERS_INVOICE_RANGE = 'Hoa don - VT!A1:F';
export const CUSTOM_VTTH_ITEMS_RANGE = 'Ban nhap thong tin VTTH!A1:AA';
export const CHEMICAL_TENDERS_CONTRACTS_RANGE = 'Thông tin gói thầu!A1:T';
export const CHEMICAL_TENDERS_ITEMS_RANGE = 'Ban nhap thong tin HCXN!A1:U';
export const CHEMICAL_TENDERS_INVOICE_RANGE = 'Hoá đơn HC!A1:F';
export const ORDER_CONFIRMATION_RANGE = 'XacNhanGoiHang!A1:N';

export const RETAIL_SUMMARY_RANGE = 'XNT_KHOLE!A1:Z';
export const RETAIL_HISTORY_RANGE = 'nhap_su_dung kho le!A1:O';
export const RETAIL_HOSPITAL_REPORT_RANGE = 'BAO_CAO_TOAN_VIEN!A1:AA';

export const MAIN_SUMMARY_RANGE = 'TongHop!A1:K';
export const MAIN_INBOUND_RANGE = 'NhapKho!A1:L';
export const MAIN_OUTBOUND_RANGE = 'XuatKho!A1:L';
export const MAIN_CATALOG_RANGE = 'DM_VatTu!A1:K';
export const MAIN_DEPT_USAGE_RANGE = 'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA1:AF';

export const DEFAULT_LOW_STOCK_THRESHOLD = 10;
export const CRITICAL_EXPIRY_DAYS = 90;
export const WARNING_EXPIRY_DAYS = 180;
const VN_UTC_OFFSET_MS = 7 * 3_600_000;

export function getTodayVnIsoDate(): string {
  return new Date(Date.now() + VN_UTC_OFFSET_MS).toISOString().slice(0, 10);
}

export const DEFAULT_DEPARTMENT_HEADERS = [
  'Khoa Khám bệnh',
  'Khoa Nội',
  'Khoa Ngoại',
  'Khoa Gây mê hồi sức',
  'Khoa Phục hồi chức năng',
  'Khoa Sản',
  'Khoa Hồi sức chống độc',
  'Khoa Lão khoa',
  'Khoa Nhi',
  'Khoa Châm cứu',
  'Khoa Ngũ Quan',
  'Phòng khám A',
] as const;

export const RETAIL_NOTE_BADGES = [
  'Da liễu',
  'RHM',
  'TMH',
  'Tủ trực',
] as const;

export type RetailNoteBadge = (typeof RETAIL_NOTE_BADGES)[number];
