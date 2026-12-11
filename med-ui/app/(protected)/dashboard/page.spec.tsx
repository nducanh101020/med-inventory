import { render, screen } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { describe, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(protected)/dashboard/page';

vi.mock('@/hooks/use-auth-me', () => ({
  useAuthMe: () => ({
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
  }),
}));

describe('/dashboard Overview KPI cards', () => {
  it('renders Tồn kho chính, Tiêu thụ Kho Lẻ, and Tổng giá trị Gói thầu without Cảnh báo date Kho Chính', () => {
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
});
