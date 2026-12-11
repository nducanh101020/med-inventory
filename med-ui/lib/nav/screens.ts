export type ScreenPermissionKey = 'retailWarehouse' | 'mainWarehouse' | 'tenders';

export interface AppScreenDefinition {
  id: 'dashboard' | 'settings' | ScreenPermissionKey;
  title: string;
  headerTitle: string;
  subtitle: string;
  href: string;
  permissionKey?: ScreenPermissionKey;
  hidden?: boolean;
}

export const APP_SCREENS: readonly AppScreenDefinition[] = [
  {
    id: 'dashboard',
    title: 'Tổng quan',
    headerTitle: 'Dashboard Tổng Quan',
    subtitle: 'Trạng thái quyền truy cập Google Spreadsheets theo tài khoản hiện tại.',
    href: '/dashboard',
  },
  {
    id: 'retailWarehouse',
    title: 'Kho Lẻ',
    headerTitle: 'Quản Lý Kho Lẻ',
    subtitle: 'Theo dõi XNT_KHOLE, 12 khoa/phòng & lịch sử Khoa Ngũ Quan',
    href: '/retail-warehouse',
    permissionKey: 'retailWarehouse',
  },
  {
    id: 'mainWarehouse',
    title: 'Kho Chính',
    headerTitle: 'Quản Lý Kho Chính',
    subtitle: 'Quản lý TongHop, Cảnh báo date NhapKho & xuất XuatKho',
    href: '/main-warehouse',
    permissionKey: 'mainWarehouse',
  },
  {
    id: 'tenders',
    title: 'Thầu & Tiếp Liệu',
    headerTitle: 'Quản Lý Thầu & Tiếp Liệu',
    subtitle: 'Theo dõi Gói thầu theo Phần, tiến độ thực hiện Mã & xuất Excel',
    href: '/tenders',
    permissionKey: 'tenders',
  },
  {
    id: 'settings',
    title: 'Cấu hình Sheet',
    headerTitle: 'Cấu hình Nguồn Dữ Liệu',
    subtitle: 'Quản lý Link Google Sheets, vùng từ ô đến ô và Ngày tổng hợp',
    href: '/settings',
    hidden: true,
  },
];

export const SIDEBAR_SCREENS = APP_SCREENS.filter((screen) => !screen.hidden);

export const BUSINESS_MODULE_SCREENS = APP_SCREENS.filter(
  (screen): screen is AppScreenDefinition & { permissionKey: ScreenPermissionKey } =>
    Boolean(screen.permissionKey),
);

export function getScreenTitleByPathname(pathname: string | null): string {
  if (!pathname) {
    return 'Med Inventory';
  }
  const matched = APP_SCREENS.find((screen) => screen.href === pathname);
  return matched?.headerTitle ?? 'Med Inventory';
}
