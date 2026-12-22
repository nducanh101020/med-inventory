import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from '@/app/(protected)/dashboard/page';
import ProtectedLayout from '@/app/(protected)/layout';
import { AuthProvider } from '@/lib/auth/auth-context';
import {
  clearAuthSession,
  getAccessToken,
  notifyAuthExpired,
  setAuthSession,
} from '@/lib/auth/token-store';
import type {
  AuthMeResponse,
  DashboardOverviewResponse,
} from '@/services/types';

const replaceMock = vi.fn();
let currentPathname = '/dashboard';
let currentSearch = '';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: replaceMock,
  }),
  usePathname: () => currentPathname,
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

const authMeFixture: AuthMeResponse = {
  user: {
    sub: 'google-sub-1',
    email: 'kho.duoc@hospital.vn',
    name: 'Nguyễn Văn Kho',
  },
  permissions: {
    retailWarehouse: { status: 'granted', spreadsheetId: 'sheet-retail-1' },
    mainWarehouse: {
      status: 'denied',
      spreadsheetId: 'sheet-main-2',
      reason: 'FORBIDDEN',
    },
    tenders: { status: 'granted', spreadsheetId: 'sheet-tenders-3' },
    chemicalTenders: { status: 'granted', spreadsheetId: 'sheet-hcxn-4' },
  },
};

const dashboardOverviewFixture: DashboardOverviewResponse = {
  status: 'OK',
  hospitalReport: {
    status: 'EMPTY',
    message: 'Báo cáo BAO_CAO_TOAN_VIEN tạm ẩn trên Dashboard.',
  },
  crossDepartmentUsage: {
    departments: [
      {
        department: 'Khoa Nội',
        mainUsageValueVnd: 1_000_000,
        retailUsageValueVnd: 500_000,
        totalUsageValueVnd: 1_500_000,
        transactionCount: 2,
      },
    ],
    dailyTrend: [
      {
        date: '2026-11-05',
        mainUsageValueVnd: 1_000_000,
        retailUsageValueVnd: 500_000,
        totalUsageValueVnd: 1_500_000,
      },
    ],
    totalMainUsageVnd: 1_000_000,
    totalRetailUsageVnd: 500_000,
    totalUsageVnd: 1_500_000,
    mainSourceStatus: 'OK',
    retailSourceStatus: 'OK',
  },
  monthlyDepartmentUsage: {
    months: ['2026-11'],
    departments: [
      {
        department: 'Khoa Nội',
        totalUsageValueVnd: 1_000_000,
        totalCatalogCount: 2,
        points: [
          { month: '2026-11', usageValueVnd: 1_000_000, catalogCount: 2 },
        ],
      },
    ],
    totalUsageVnd: 1_000_000,
    totalCatalogCount: 2,
    mainSourceStatus: 'OK',
  },
  meta: {
    cachedAt: '2026-12-22T00:00:00.000Z',
    retailSpreadsheetId: 'sheet-retail-1',
    mainSpreadsheetId: 'sheet-main-2',
  },
};

function renderProtectedShell(
  children: React.ReactNode,
  cacheMap = new Map<string, { data?: unknown }>(),
) {
  return render(
    <SWRConfig value={{ provider: () => cacheMap }}>
      <AuthProvider>
        <ProtectedLayout>{children}</ProtectedLayout>
      </AuthProvider>
    </SWRConfig>,
  );
}

describe('AuthGate, protected sidebar navigation, and /dashboard shell', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api/v1');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'client-id.apps.googleusercontent.com');
    replaceMock.mockReset();
    currentPathname = '/dashboard';
    currentSearch = '';
    clearAuthSession();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
    vi.unstubAllEnvs();
  });

  it('hides protected content and redirects to /login?next=... when unauthenticated', async () => {
    currentPathname = '/retail-warehouse';
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    renderProtectedShell(<div>Secret Retail Content</div>);

    expect(screen.queryByText('Secret Retail Content')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        '/login?next=%2Fretail-warehouse',
      );
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('loads /auth/me and auto-loads /dashboard on /dashboard, refreshes permissions and overview (?refresh=true), preserves identity across silent token rotation, and purges SWR cache on sign out', async () => {
    setAuthSession('valid-token-abc', 3600);
    const cacheMap = new Map<string, { data?: unknown }>();

    const fetchSpy = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(authMeFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/dashboard')) {
        return new Response(JSON.stringify(dashboardOverviewFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ message: 'Unexpected URL' }), {
        status: 404,
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderProtectedShell(<DashboardPage />, cacheMap);

    await waitFor(() => {
      expect(screen.getByText('Nguyễn Văn Kho')).toBeInTheDocument();
      expect(
        screen.getByText('Xu hướng giá trị sử dụng toàn viện theo ngày'),
      ).toBeInTheDocument();
    });

    // Only /auth/me and /dashboard are called — never /tenders, /retail-warehouse, or /main-warehouse
    const calledUrls = fetchSpy.mock.calls.map(([input]) => String(input));
    expect(calledUrls).toEqual([
      'https://api.example.test/api/v1/auth/me',
      'https://api.example.test/api/v1/dashboard',
    ]);
    for (const url of calledUrls) {
      expect(url).not.toContain('/tenders');
      expect(url).not.toContain('/retail-warehouse');
      expect(url).not.toContain('/main-warehouse');
    }

    // Sidebar preserves all routes and marks denied module with a lock indicator
    expect(screen.getByRole('link', { name: /kho lẻ/i })).toHaveAttribute(
      'href',
      '/retail-warehouse',
    );
    expect(screen.getByRole('link', { name: /kho chính/i })).toHaveAttribute(
      'href',
      '/main-warehouse',
    );
    expect(screen.getByRole('link', { name: /thầu & tiếp liệu/i })).toHaveAttribute(
      'href',
      '/tenders',
    );
    expect(
      screen.getByRole('link', { name: /vật tư tiêu hao \(vtth\)/i }),
    ).toHaveAttribute('href', '/tenders');
    expect(
      screen.getByRole('link', { name: /hóa chất xét nghiệm \(hcxn\)/i }),
    ).toHaveAttribute('href', '/tenders/chemicals');
    expect(screen.getAllByLabelText(/chưa có quyền/i).length).toBeGreaterThanOrEqual(1);

    // Silent token refresh keeps authMe mounted with zero extra /auth/me or /dashboard calls
    act(() => {
      setAuthSession('silently-rotated-token', 3600);
    });
    expect(screen.getByText('Nguyễn Văn Kho')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Clicking "Làm mới" triggers /dashboard?refresh=true
    await user.click(screen.getByRole('button', { name: /^làm mới$/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/dashboard?refresh=true',
        expect.anything(),
      );
    });

    // Clicking "Kiểm tra lại quyền" triggers /auth/me?refresh=true
    await user.click(screen.getByRole('button', { name: /kiểm tra lại quyền/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/auth/me?refresh=true',
        expect.anything(),
      );
    });

    expect(cacheMap.size).toBeGreaterThan(0);

    // Sign out clears session + SWR cache keys and returns to /login (no ?reason=expired)
    await user.click(screen.getByRole('button', { name: /nguyễn văn kho/i }));
    const logoutItem = await screen.findByRole('menuitem', { name: /đăng xuất/i });
    await user.click(logoutItem);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/login');
    });
    expect(getAccessToken()).toBeNull();
    expect(
      [...cacheMap.entries()].every(
        ([key, state]) =>
          (!key.includes('auth/me') && !key.includes('dashboard-overview')) ||
          state?.data === undefined,
      ),
    ).toBe(true);
  });

  it('preserves ?reason=expired and ?next=... when notifyAuthExpired fires mid-session', async () => {
    setAuthSession('active-token', 3600);
    currentPathname = '/dashboard';

    globalThis.fetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/dashboard')) {
        return new Response(JSON.stringify(dashboardOverviewFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(authMeFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    renderProtectedShell(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Nguyễn Văn Kho')).toBeInTheDocument();
    });

    act(() => {
      notifyAuthExpired();
    });

    await waitFor(() => {
    expect(replaceMock).toHaveBeenCalledWith(
        '/login?reason=expired&next=%2Fdashboard',
      );
    });
    expect(replaceMock).not.toHaveBeenCalledWith('/login?next=%2Fdashboard');
  });

  it('renders Danh sách gói thầu, VTTH, HCXN, and pinned tenderSources (with LockIcon when denied), while keeping unpinned sources and /settings hidden from Sidebar', async () => {
    setAuthSession('active-token', 3600);
    currentPathname = '/tenders/custom';
    currentSearch = 'source=goi-vtth-2027';

    const customAuthMe = {
      ...authMeFixture,
      tenderSources: [
        {
          id: 'goi-vtth-2027',
          name: 'Gói VTTH 2027',
          formatPreset: 'vtth' as const,
          spreadsheetId: 'sheet-custom-1',
          pinnedToSidebar: true,
          permission: { status: 'granted' as const, spreadsheetId: 'sheet-custom-1' },
        },
        {
          id: 'sinh-pham-locked',
          name: 'Sinh phẩm XN Locked',
          formatPreset: 'hcxn' as const,
          spreadsheetId: 'sheet-custom-2',
          pinnedToSidebar: true,
          permission: {
            status: 'denied' as const,
            spreadsheetId: 'sheet-custom-2',
            reason: 'FORBIDDEN' as const,
          },
        },
        {
          id: 'unpinned-source',
          name: 'Gói thầu không ghim',
          formatPreset: 'vtth' as const,
          spreadsheetId: 'sheet-custom-3',
          pinnedToSidebar: false,
          permission: { status: 'granted' as const, spreadsheetId: 'sheet-custom-3' },
        },
      ],
    };

    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(customAuthMe), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    renderProtectedShell(<div>Custom Tender Page</div>);

    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: /danh sách gói thầu/i }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole('link', { name: /danh sách gói thầu/i }),
    ).toHaveAttribute('href', '/tenders/list');
    expect(
      screen.getByRole('link', { name: /vật tư tiêu hao \(vtth\)/i }),
    ).toHaveAttribute('href', '/tenders');
    expect(
      screen.getByRole('link', { name: /hóa chất xét nghiệm \(hcxn\)/i }),
    ).toHaveAttribute('href', '/tenders/chemicals');

    const pinnedGrantedLink = screen.getByRole('link', {
      name: /gói vtth 2027/i,
    });
    expect(pinnedGrantedLink).toHaveAttribute(
      'href',
      '/tenders/custom?source=goi-vtth-2027',
    );
    expect(pinnedGrantedLink).toHaveAttribute('data-active');

    const pinnedDeniedLink = screen.getByRole('link', {
      name: /sinh phẩm xn locked/i,
    });
    expect(pinnedDeniedLink).toHaveAttribute(
      'href',
      '/tenders/custom?source=sinh-pham-locked',
    );
    expect(pinnedDeniedLink).not.toHaveAttribute('data-active');
    expect(
      pinnedDeniedLink.querySelector('[aria-label="Chưa có quyền"]'),
    ).not.toBeNull();

    expect(
      screen.queryByRole('link', { name: /gói thầu không ghim/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /cấu hình sheet/i }),
    ).not.toBeInTheDocument();
  });
});
