import { render, screen } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { describe, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(protected)/dashboard/page';
import type {
  AuthMeResponse,
  DashboardOverviewResponse,
} from '@/services/types';

const defaultAuthMeValue: {
  authMe: AuthMeResponse;
  isValidating: boolean;
  refreshPermissions: () => void;
} = {
  authMe: {
    user: {
      sub: 'sub-1',
      email: 'kho@hospital.vn',
      name: 'Nhân viên Kho',
    },
    permissions: {
      mainWarehouse: { status: 'granted', spreadsheetId: 'main-id' },
      retailWarehouse: { status: 'granted', spreadsheetId: 'retail-id' },
      tenders: { status: 'granted', spreadsheetId: 'tenders-id' },
    },
  },
  isValidating: false,
  refreshPermissions: vi.fn(),
};

const mockUseAuthMe = vi.fn(() => defaultAuthMeValue);

vi.mock('@/hooks/use-auth-me', () => ({
  useAuthMe: () => mockUseAuthMe(),
}));

const mockUseDashboardOverview = vi.fn<
  () => {
    data?: DashboardOverviewResponse;
    error?: unknown;
    isInvalidRange: boolean;
    hasRequested: boolean;
    isLoading: boolean;
    isValidating: boolean;
    loadOverview: () => void;
    refreshOverview: () => void;
  }
>(() => ({
  data: undefined,
  error: undefined,
  isInvalidRange: false,
  hasRequested: false,
  isLoading: false,
  isValidating: false,
  loadOverview: vi.fn(),
  refreshOverview: vi.fn(),
}));

vi.mock('@/hooks/use-dashboard-overview', () => ({
  useDashboardOverview: () => mockUseDashboardOverview(),
}));

describe('/dashboard Overview KPI cards & comparison charts', () => {
  it('renders Tồn kho chính, Tiêu thụ Kho Lẻ, and Tổng giá trị Gói thầu without Cảnh báo date Kho Chính', () => {
    mockUseDashboardOverview.mockReturnValue({
      data: undefined,
      error: undefined,
      isInvalidRange: false,
      hasRequested: false,
      isLoading: false,
      isValidating: false,
      loadOverview: vi.fn(),
      refreshOverview: vi.fn(),
    });

    const cacheMap = new Map<string, { data?: unknown }>([
      [
        '/main-warehouse',
        {
          data: {
            status: 'OK',
            kpis: {
              totalItems: 12,
              totalClosingValueVnd: 5000000,
              expiredCount: 2,
              critical3mCount: 1,
              outOfStockCount: 3,
            },
          },
        },
      ],
      [
        '/retail-warehouse',
        {
          data: {
            status: 'OK',
            kpis: {
              totalUsageValueVnd: 1200000,
              totalClosingValueVnd: 3000000,
            },
          },
        },
      ],
      [
        '/tenders',
        {
          data: {
            status: 'OK',
            kpis: {
              totalContractValueVnd: 8000000,
              totalPackages: 4,
              totalItems: 20,
            },
          },
        },
      ],
    ]);

    render(
      <SWRConfig value={{ provider: () => cacheMap }}>
        <DashboardPage />
      </SWRConfig>,
    );

    expect(screen.getByText('Tồn kho chính')).toBeInTheDocument();
    expect(screen.getByText('Tiêu thụ Kho Lẻ')).toBeInTheDocument();
    expect(screen.getByText('Tổng giá trị Gói thầu')).toBeInTheDocument();
    expect(
      screen.queryByText('Cảnh báo date Kho Chính'),
    ).not.toBeInTheDocument();
  });

  it('renders all 6 comparison charts with concrete values and places the Kho Chính/Kho Lẻ & Nhóm hàng charts at the bottom', () => {
    mockUseDashboardOverview.mockReturnValue({
      data: {
        status: 'OK',
        hospitalReport: {
          status: 'OK',
          totals: {
            periodFrom: '2026-11-01',
            periodTo: '2026-11-30',
            totalItems: 341,
            openMainVnd: 1_761_389_709,
            openRetailVnd: 97_741_392,
            openTotalVnd: 1_859_131_101,
            inboundVnd: 318_300_299,
            internalTransferVnd: 62_065_400,
            outboundMainVnd: 818_401_924,
            outboundRetailVnd: 47_713_811,
            totalUsageVnd: 866_115_735,
            closeMainVnd: 1_348_974_074,
            closeRetailVnd: 112_092_981,
            closeTotalVnd: 1_461_067_055,
            balanceAnomalyCount: 18,
          },
          categories: [
            {
              category: 'Hóa chất',
              itemCount: 120,
              activeCount: 62,
              dormantCount: 20,
              dormantValueVnd: 84_981_303,
              openingValueVnd: 508_045_443,
              inboundValueVnd: 249_383_099,
              outboundMainValueVnd: 611_397_739,
              outboundRetailValueVnd: 0,
              totalUsageValueVnd: 611_397_739,
              closingMainValueVnd: 290_284_453,
              closingRetailValueVnd: 0,
              closingValueVnd: 290_284_453,
              usageSharePercent: 70.6,
              closingSharePercent: 19.9,
            },
          ],
          topUsageItems: [
            {
              idVt: 'FLU009',
              name: 'Fluorocell WDF',
              category: 'Hóa chất',
              unit: 'Hộp',
              usageValueVnd: 85_995_000,
              mainUsageValueVnd: 85_995_000,
              retailUsageValueVnd: 0,
              closingValueVnd: 0,
              closingRetailValueVnd: 0,
              usageSharePercent: 9.9,
              closingSharePercent: 0,
            },
          ],
          topRetailUsageItems: [
            {
              idVt: 'DAY056',
              name: 'Dây truyền dịch Kawa',
              category: 'Vật tư',
              unit: 'Cái',
              usageValueVnd: 9_878_400,
              mainUsageValueVnd: 0,
              retailUsageValueVnd: 9_878_400,
              closingValueVnd: 5_067_090,
              closingRetailValueVnd: 5_067_090,
              usageSharePercent: 20.7,
              closingSharePercent: 4.5,
            },
          ],
          topClosingStockItems: [
            {
              idVt: 'BOT005',
              name: 'Bộ trang phục phòng chống dịch',
              category: 'Vật tư',
              unit: 'Bộ',
              usageValueVnd: 0,
              mainUsageValueVnd: 0,
              retailUsageValueVnd: 0,
              closingValueVnd: 198_950_000,
              closingRetailValueVnd: 0,
              usageSharePercent: 0,
              closingSharePercent: 13.6,
            },
          ],
          movementBuckets: [
            {
              key: 'ACTIVE_ZERO_STOCK',
              label: 'Đang dùng nhưng đã hết tồn (= 0)',
              itemCount: 64,
              itemSharePercent: 18.8,
              usageValueVnd: 523_619_469,
              usageSharePercent: 60.5,
              closingValueVnd: 0,
              closingSharePercent: 0,
            },
          ],
        },
        crossDepartmentUsage: {
          departments: [
            {
              department: 'Khoa Xét nghiệm',
              mainUsageValueVnd: 100_000_000,
              retailUsageValueVnd: 2_000_000,
              totalUsageValueVnd: 102_000_000,
              transactionCount: 5,
            },
          ],
          dailyTrend: [
            {
              date: '2026-11-05',
              mainUsageValueVnd: 100_000_000,
              retailUsageValueVnd: 2_000_000,
              totalUsageValueVnd: 102_000_000,
            },
          ],
          totalMainUsageVnd: 100_000_000,
          totalRetailUsageVnd: 2_000_000,
          totalUsageVnd: 102_000_000,
          mainSourceStatus: 'OK',
          retailSourceStatus: 'OK',
        },
        meta: {
          cachedAt: '2026-12-17T00:00:00.000Z',
          retailSpreadsheetId: 'retail-id',
          mainSpreadsheetId: 'main-id',
        },
      },
      error: undefined,
      isInvalidRange: false,
      hasRequested: true,
      isLoading: false,
      isValidating: false,
      loadOverview: vi.fn(),
      refreshOverview: vi.fn(),
    });

    const cacheMap = new Map<string, { data?: unknown }>();
    render(
      <SWRConfig value={{ provider: () => cacheMap }}>
        <DashboardPage />
      </SWRConfig>,
    );

    const topUsageHeading = screen.getByText(
      /Top 10 vật tư \/ hóa chất sử dụng cao nhất toàn viện vs Tồn cuối/i,
    );
    const deptHeading = screen.getByText(
      /So sánh chi phí sử dụng theo Khoa\/Phòng \(Kho Chính \+ Kho Lẻ\)/i,
    );
    const warehouseCompHeading = screen.getByText(
      /So sánh Kho Chính vs Kho Lẻ \(Tồn đầu · Nhập · Xuất sử dụng · Tồn cuối\)/i,
    );
    const categoryCompHeading = screen.getByText(
      /So sánh Nhập · Sử dụng · Tồn cuối theo Nhóm hàng/i,
    );

    expect(screen.getByText(/FLU009 — Fluorocell WDF/)).toBeInTheDocument();
    expect(screen.getByText('Tồn: 0 đ')).toBeInTheDocument();
    expect(screen.getByText(/18 mã lệch cân đối/i)).toBeInTheDocument();

    // Verify Top 10 & Cross-Dept charts appear BEFORE the bottom 2 comparison charts
    expect(
      topUsageHeading.compareDocumentPosition(warehouseCompHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      deptHeading.compareDocumentPosition(categoryCompHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows "Chưa cấu hình" badge for modules whose permission reason is NOT_CONFIGURED', () => {
    mockUseAuthMe.mockReturnValueOnce({
      ...defaultAuthMeValue,
      authMe: {
        ...defaultAuthMeValue.authMe,
        permissions: {
          mainWarehouse: {
            status: 'denied',
            spreadsheetId: '',
            reason: 'NOT_CONFIGURED',
          },
          retailWarehouse: { status: 'granted', spreadsheetId: 'retail-id' },
          tenders: { status: 'granted', spreadsheetId: 'tenders-id' },
          chemicalTenders: {
            status: 'denied',
            spreadsheetId: '',
            reason: 'NOT_CONFIGURED',
          },
        },
      },
    });
    mockUseDashboardOverview.mockReturnValue({
      data: undefined,
      error: undefined,
      isInvalidRange: false,
      hasRequested: false,
      isLoading: false,
      isValidating: false,
      loadOverview: vi.fn(),
      refreshOverview: vi.fn(),
    });

    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <DashboardPage />
      </SWRConfig>,
    );

    expect(screen.getAllByText('Chưa cấu hình')).toHaveLength(2);
    expect(screen.getAllByText('Chưa cấu hình ID spreadsheet')).toHaveLength(2);
  });
});
