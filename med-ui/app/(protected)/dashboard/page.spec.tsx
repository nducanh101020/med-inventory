import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { describe, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(protected)/dashboard/page';
import { MonthlyDeptTooltipContent } from '@/components/dashboard/dashboard-overview-charts';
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
    isLoading: boolean;
    isValidating: boolean;
    refreshOverview: () => void;
  }
>(() => ({
  data: undefined,
  error: undefined,
  isInvalidRange: false,
  isLoading: false,
  isValidating: false,
  refreshOverview: vi.fn(),
}));

vi.mock('@/hooks/use-dashboard-overview', () => ({
  useDashboardOverview: () => mockUseDashboardOverview(),
}));

describe('/dashboard Overview KPI cards & active daily trend chart', () => {
  it('renders Tồn kho chính, Tiêu thụ Kho Lẻ, and Tổng giá trị Gói thầu without Cảnh báo date Kho Chính', () => {
    mockUseDashboardOverview.mockReturnValue({
      data: undefined,
      error: undefined,
      isInvalidRange: false,
      isLoading: false,
      isValidating: false,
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

  it('renders daily trend chart with info tooltip, hides commented legacy charts/cards, and triggers refreshOverview on Làm mới', async () => {
    const refreshOverviewMock = vi.fn();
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
        monthlyDepartmentUsage: {
          months: ['2026-10', '2026-11'],
          departments: [
            {
              department: 'Khoa Xét nghiệm',
              totalUsageValueVnd: 120_000_000,
              totalCatalogCount: 8,
              points: [
                { month: '2026-10', usageValueVnd: 50_000_000, catalogCount: 4 },
                { month: '2026-11', usageValueVnd: 70_000_000, catalogCount: 6 },
              ],
            },
            {
              department: 'Khoa Sản',
              totalUsageValueVnd: 80_000_000,
              totalCatalogCount: 5,
              points: [
                { month: '2026-10', usageValueVnd: 35_000_000, catalogCount: 3 },
                { month: '2026-11', usageValueVnd: 45_000_000, catalogCount: 4 },
              ],
            },
            {
              department: 'Khoa Nội',
              totalUsageValueVnd: 60_000_000,
              totalCatalogCount: 4,
              points: [
                { month: '2026-10', usageValueVnd: 25_000_000, catalogCount: 2 },
                { month: '2026-11', usageValueVnd: 35_000_000, catalogCount: 3 },
              ],
            },
            {
              department: 'Khoa Ngoại',
              totalUsageValueVnd: 40_000_000,
              totalCatalogCount: 3,
              points: [
                { month: '2026-10', usageValueVnd: 15_000_000, catalogCount: 2 },
                { month: '2026-11', usageValueVnd: 25_000_000, catalogCount: 2 },
              ],
            },
            {
              department: 'Khoa Nhi',
              totalUsageValueVnd: 20_000_000,
              totalCatalogCount: 2,
              points: [
                { month: '2026-10', usageValueVnd: 12_000_000, catalogCount: 1 },
                { month: '2026-11', usageValueVnd: 8_000_000, catalogCount: 2 },
              ],
            },
            {
              department: 'Khoa Lão khoa',
              totalUsageValueVnd: 10_000_000,
              totalCatalogCount: 1,
              points: [
                { month: '2026-10', usageValueVnd: 4_000_000, catalogCount: 1 },
                { month: '2026-11', usageValueVnd: 6_000_000, catalogCount: 1 },
              ],
            },
          ],
          totalUsageVnd: 330_000_000,
          totalCatalogCount: 18,
          mainSourceStatus: 'OK',
        },
        meta: {
          cachedAt: '2026-12-17T00:00:00.000Z',
          retailSpreadsheetId: 'retail-id',
          mainSpreadsheetId: 'main-id',
        },
      },
      error: undefined,
      isInvalidRange: false,
      isLoading: false,
      isValidating: false,
      refreshOverview: refreshOverviewMock,
    });

    const user = userEvent.setup();
    const cacheMap = new Map<string, { data?: unknown }>();
    render(
      <SWRConfig value={{ provider: () => cacheMap }}>
        <DashboardPage />
      </SWRConfig>,
    );

    // Both active charts are rendered in order: monthly dept LineChart ABOVE daily trend AreaChart
    const monthlyHeading = screen.getByText(
      /Tiêu thụ từng Khoa\/Phòng theo từng tháng/i,
    );
    const dailyHeading = screen.getByText(
      'Xu hướng giá trị sử dụng toàn viện theo ngày',
    );
    expect(monthlyHeading).toBeInTheDocument();
    expect(dailyHeading).toBeInTheDocument();
    expect(
      monthlyHeading.compareDocumentPosition(dailyHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Shadcn Alert callout explains exclusion of internal Kho lẻ transfers & department normalization
    const monthlyCard = monthlyHeading.closest('[data-slot="card"]') as HTMLElement;
    expect(monthlyCard).not.toBeNull();
    const exclusionAlert = within(monthlyCard).getByRole('alert');
    expect(exclusionAlert).toHaveAttribute('data-slot', 'alert');
    expect(exclusionAlert).toHaveTextContent(/XuatKho/i);
    expect(exclusionAlert).toHaveTextContent(/Kho lẻ tây y/i);
    expect(exclusionAlert).toHaveTextContent(/Kho lẻ nội trú/i);

    // Info icon button opens Tooltip for monthly chart with sheet, columns, and formulas
    const monthlyInfoButton = within(monthlyCard).getByRole('button', {
      name: /thông tin nguồn dữ liệu biểu đồ tiêu thụ theo tháng/i,
    });
    await user.hover(monthlyInfoButton);
    const monthlyTooltipHeading = await screen.findByText(
      /Nguồn dữ liệu biểu đồ tiêu thụ Khoa\/Phòng theo tháng/i,
    );
    const monthlyTooltipPopup = monthlyTooltipHeading.closest(
      '[data-slot="tooltip-content"]',
    );
    expect(monthlyTooltipPopup).not.toBeNull();
    expect(monthlyTooltipPopup).toHaveTextContent(/XuatKho/i);
    expect(monthlyTooltipPopup).toHaveTextContent(/Ngày sử dụng/i);
    expect(monthlyTooltipPopup).toHaveTextContent(/Khoa phòng/i);
    expect(monthlyTooltipPopup).toHaveTextContent(/Mã VT/i);
    expect(monthlyTooltipPopup).toHaveTextContent(/Giá trị sử dụng/i);
    expect(monthlyTooltipPopup).toHaveTextContent(/Mã VT duy nhất/i);
    expect(monthlyTooltipPopup).toHaveTextContent(/SUM/i);

    // Default Top 5 selection: Top 5 chips pressed, 6th dept ("Khoa Lão khoa") not pressed and absent from table
    const deptTable = within(monthlyCard).getByRole('table');
    expect(
      within(monthlyCard).getByRole('button', { name: /Khoa Xét nghiệm/i }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(monthlyCard).getByRole('button', { name: /Khoa Nhi/i }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(monthlyCard).getByRole('button', { name: /Khoa Lão khoa/i }),
    ).toHaveAttribute('aria-pressed', 'false');
    expect(within(deptTable).getByText('Khoa Xét nghiệm')).toBeInTheDocument();
    expect(within(deptTable).queryByText('Khoa Lão khoa')).not.toBeInTheDocument();

    // Detail table shows BOTH VNĐ amount and distinct Mã VT catalog count per point
    expect(within(deptTable).getByText('10/2026')).toBeInTheDocument();
    expect(within(deptTable).getByText('11/2026')).toBeInTheDocument();
    const xrayRow = within(deptTable).getByText('Khoa Xét nghiệm').closest('tr')!;
    expect(within(xrayRow).getByText('50.000.000 đ')).toBeInTheDocument();
    expect(within(xrayRow).getByText('4 danh mục')).toBeInTheDocument();
    expect(within(xrayRow).getByText('70.000.000 đ')).toBeInTheDocument();
    expect(within(xrayRow).getByText('6 danh mục')).toBeInTheDocument();
    expect(within(xrayRow).getByText('120.000.000 đ')).toBeInTheDocument();
    expect(within(xrayRow).getByText('8 danh mục')).toBeInTheDocument();

    // "Tất cả" shows all 6 departments including Khoa Lão khoa
    await user.click(
      within(monthlyCard).getByRole('button', { name: /^tất cả$/i }),
    );
    expect(
      within(monthlyCard).getByRole('button', { name: /Khoa Lão khoa/i }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(within(deptTable).getByText('Khoa Lão khoa')).toBeInTheDocument();

    // Toggling down to <= 2 departments enables direct point labels and updates table
    await user.click(
      within(monthlyCard).getByRole('button', { name: /^bỏ chọn$/i }),
    );
    expect(
      within(monthlyCard).getByText(
        /Chọn ít nhất một Khoa\/Phòng để hiển thị biểu đồ đường/i,
      ),
    ).toBeInTheDocument();

    await user.click(
      within(monthlyCard).getByRole('button', { name: /Khoa Xét nghiệm/i }),
    );
    await user.click(
      within(monthlyCard).getByRole('button', { name: /Khoa Sản/i }),
    );
    expect(
      monthlyCard.querySelector('[data-direct-labels="true"]'),
    ).not.toBeNull();
    const updatedTable = within(monthlyCard).getByRole('table');
    expect(within(updatedTable).queryByText('Khoa Nội')).not.toBeInTheDocument();
    expect(within(updatedTable).getByText('Khoa Sản')).toBeInTheDocument();

    // Clicking "Top 5" restores default 5 departments
    await user.click(
      within(monthlyCard).getByRole('button', { name: /^top 5$/i }),
    );
    expect(within(updatedTable).getByText('Khoa Nhi')).toBeInTheDocument();
    expect(
      within(updatedTable).queryByText('Khoa Lão khoa'),
    ).not.toBeInTheDocument();

    // Commented legacy charts, BAO_CAO_TOAN_VIEN summary cards, manual load button, and scale chart are NOT rendered
    expect(
      screen.queryByText(/Top 10 vật tư \/ hóa chất sử dụng cao nhất toàn viện vs Tồn cuối/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Top 5 tiêu thụ Kho Lẻ lớn nhất/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Top 5 tồn kho cuối kỳ lớn nhất toàn viện/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Cơ cấu trạng thái vận động danh mục/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/So sánh chi phí sử dụng theo Khoa\/Phòng/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/So sánh Kho Chính vs Kho Lẻ/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/So sánh Nhập · Sử dụng · Tồn cuối theo Nhóm hàng/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/So sánh quy mô giá trị các phân hệ \(VNĐ\)/i),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Tồn đầu kỳ toàn viện')).not.toBeInTheDocument();
    expect(screen.queryByText('Tải biểu đồ toàn viện')).not.toBeInTheDocument();

    // Info icon button opens Tooltip with exact data sources & aggregation rules
    const infoButton = screen.getByRole('button', {
      name: /thông tin nguồn dữ liệu biểu đồ xu hướng/i,
    });
    await user.hover(infoButton);
    const tooltipHeading = await screen.findByText(
      /Nguồn dữ liệu biểu đồ xu hướng theo ngày/i,
    );
    const tooltipPopup = tooltipHeading.closest('[data-slot="tooltip-content"]');
    expect(tooltipPopup).not.toBeNull();
    expect(tooltipPopup).toHaveTextContent(/XuatKho/i);
    expect(tooltipPopup).toHaveTextContent(/Kho lẻ tây y/i);
    expect(tooltipPopup).toHaveTextContent(/Kho lẻ nội trú/i);
    expect(tooltipPopup).toHaveTextContent(/nhap_su_dung kho le/i);
    expect(tooltipPopup).toHaveTextContent(/Ngày sử dụng/i);
    expect(tooltipPopup).toHaveTextContent(/Khoa phòng/i);
    expect(tooltipPopup).toHaveTextContent(/Giá trị sử dụng/i);

    // Clicking "Làm mới" triggers refreshOverview
    await user.click(screen.getByRole('button', { name: /^làm mới$/i }));
    expect(refreshOverviewMock).toHaveBeenCalledTimes(1);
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
      isLoading: false,
      isValidating: false,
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

  it('gracefully handles PERMISSION_DENIED and NOT_CONFIGURED on monthly department chart while keeping daily trend card', () => {
    mockUseDashboardOverview.mockReturnValue({
      data: {
        status: 'OK',
        hospitalReport: {
          status: 'EMPTY',
          message: 'Báo cáo BAO_CAO_TOAN_VIEN tạm ẩn trên Dashboard.',
        },
        crossDepartmentUsage: {
          departments: [],
          dailyTrend: [
            {
              date: '2026-11-05',
              mainUsageValueVnd: 0,
              retailUsageValueVnd: 2_000_000,
              totalUsageValueVnd: 2_000_000,
            },
          ],
          totalMainUsageVnd: 0,
          totalRetailUsageVnd: 2_000_000,
          totalUsageVnd: 2_000_000,
          mainSourceStatus: 'PERMISSION_DENIED',
          retailSourceStatus: 'OK',
        },
        monthlyDepartmentUsage: {
          months: [],
          departments: [],
          totalUsageVnd: 0,
          totalCatalogCount: 0,
          mainSourceStatus: 'PERMISSION_DENIED',
        },
        meta: {
          cachedAt: '2026-12-22T00:00:00.000Z',
          retailSpreadsheetId: 'retail-id',
          mainSpreadsheetId: 'main-id',
        },
      },
      error: undefined,
      isInvalidRange: false,
      isLoading: false,
      isValidating: false,
      refreshOverview: vi.fn(),
    });

    const { rerender } = render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <DashboardPage />
      </SWRConfig>,
    );

    expect(
      screen.getByText(/Tiêu thụ từng Khoa\/Phòng theo từng tháng/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/chưa có quyền đọc spreadsheet Kho Chính/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Xu hướng giá trị sử dụng toàn viện theo ngày'),
    ).toBeInTheDocument();

    mockUseDashboardOverview.mockReturnValue({
      data: {
        status: 'OK',
        hospitalReport: {
          status: 'EMPTY',
          message: 'Báo cáo BAO_CAO_TOAN_VIEN tạm ẩn trên Dashboard.',
        },
        crossDepartmentUsage: {
          departments: [],
          dailyTrend: [],
          totalMainUsageVnd: 0,
          totalRetailUsageVnd: 0,
          totalUsageVnd: 0,
          mainSourceStatus: 'NOT_CONFIGURED',
          retailSourceStatus: 'NOT_CONFIGURED',
        },
        monthlyDepartmentUsage: {
          months: [],
          departments: [],
          totalUsageVnd: 0,
          totalCatalogCount: 0,
          mainSourceStatus: 'NOT_CONFIGURED',
        },
        meta: {
          cachedAt: '2026-12-22T00:00:00.000Z',
          retailSpreadsheetId: '',
          mainSpreadsheetId: '',
        },
      },
      error: undefined,
      isInvalidRange: false,
      isLoading: false,
      isValidating: false,
      refreshOverview: vi.fn(),
    });

    rerender(
      <SWRConfig value={{ provider: () => new Map() }}>
        <DashboardPage />
      </SWRConfig>,
    );

    expect(
      screen.getByText(/Chưa cấu hình spreadsheet Kho Chính/i),
    ).toBeInTheDocument();
  });

  it('renders both VNĐ amount and distinct catalog count in MonthlyDeptTooltipContent', () => {
    render(
      <MonthlyDeptTooltipContent
        active
        payload={[
          {
            dataKey: 'dept_0_vnd',
            payload: {
              month: '2026-10',
              monthLabel: '10/2026',
              dept_0_vnd: 50_000_000,
              dept_0_count: 4,
              dept_1_vnd: 35_000_000,
              dept_1_count: 3,
            },
          },
        ]}
        entries={[
          {
            department: 'Khoa Xét nghiệm',
            color: 'var(--chart-1)',
            valueKey: 'dept_0_vnd',
            countKey: 'dept_0_count',
          },
          {
            department: 'Khoa Sản',
            color: 'var(--chart-2)',
            valueKey: 'dept_1_vnd',
            countKey: 'dept_1_count',
          },
        ]}
      />,
    );

    expect(screen.getByText('Tháng 10/2026')).toBeInTheDocument();
    expect(screen.getByText('Khoa Xét nghiệm')).toBeInTheDocument();
    expect(screen.getByText('50.000.000 đ')).toBeInTheDocument();
    expect(screen.getByText('(4 danh mục)')).toBeInTheDocument();
    expect(screen.getByText('Khoa Sản')).toBeInTheDocument();
    expect(screen.getByText('35.000.000 đ')).toBeInTheDocument();
    expect(screen.getByText('(3 danh mục)')).toBeInTheDocument();
  });
});
