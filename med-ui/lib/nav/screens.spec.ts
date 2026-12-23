import { describe, expect, it } from 'vitest';
import {
  APP_SCREENS,
  BUSINESS_MODULE_SCREENS,
  getScreenTitleByPathname,
  SIDEBAR_SCREENS,
} from './screens';

describe('navigation screens config', () => {
  it('hides settings from SIDEBAR_SCREENS while keeping business screens and title resolution', () => {
    expect(SIDEBAR_SCREENS.map((screen) => screen.id)).toEqual([
      'dashboard',
      'retailWarehouse',
      'mainWarehouse',
      'tenders',
    ]);
    expect(SIDEBAR_SCREENS.some((screen) => screen.id === 'settings')).toBe(
      false,
    );
    expect(BUSINESS_MODULE_SCREENS.map((screen) => screen.id)).toEqual([
      'retailWarehouse',
      'mainWarehouse',
      'tenders',
      'chemicalTenders',
    ]);
    expect(APP_SCREENS.some((screen) => screen.id === 'settings')).toBe(true);
    expect(APP_SCREENS.some((screen) => screen.id === 'tenderList')).toBe(true);
    expect(getScreenTitleByPathname('/tenders/list')).toBe(
      'Danh sách Gói thầu',
    );
    expect(getScreenTitleByPathname('/tenders/chemicals')).toBe(
      'Quản Lý Hóa Chất Xét Nghiệm',
    );
    expect(getScreenTitleByPathname('/tenders/custom')).toBe(
      'Chi tiết Gói thầu mở rộng',
    );
    expect(getScreenTitleByPathname('/settings')).toBe(
      'Cấu hình Nguồn Dữ Liệu',
    );
    expect(APP_SCREENS.find((s) => s.id === 'tenders')?.navTitle).toBe(
      'Vật tư tiêu hao (VTTH) · QĐ 368',
    );
    expect(APP_SCREENS.find((s) => s.id === 'chemicalTenders')?.navTitle).toBe(
      'Hóa chất xét nghiệm (HCXN) · QĐ 361',
    );
  });
});
