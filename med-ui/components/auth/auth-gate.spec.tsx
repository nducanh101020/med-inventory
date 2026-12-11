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
import type { AuthMeResponse } from '@/services/types';

const replaceMock = vi.fn();
let currentPathname = '/dashboard';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: replaceMock,
  }),
  usePathname: () => currentPathname,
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

  it('loads /auth/me on /dashboard, refreshes permissions (?refresh=true), preserves identity across silent token rotation, and purges SWR cache on sign out', async () => {
    setAuthSession('valid-token-abc', 3600);
    const cacheMap = new Map<string, { data?: unknown }>();

    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(authMeFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderProtectedShell(<DashboardPage />, cacheMap);

    await waitFor(() => {
      expect(screen.getByText('Nguyễn Văn Kho')).toBeInTheDocument();
    });

    // Only /auth/me is called — never /tenders, /retail-warehouse, or /main-warehouse
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(String(fetchSpy.mock.calls[0]?.[0])).toBe(
      'https://api.example.test/api/v1/auth/me',
    );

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

    // Silent token refresh keeps authMe mounted with zero extra /auth/me call
    act(() => {
      setAuthSession('silently-rotated-token', 3600);
    });
    expect(screen.getByText('Nguyễn Văn Kho')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Clicking "Kiểm tra lại quyền" triggers ?refresh=true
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
        ([key, state]) => !key.includes('auth/me') || state?.data === undefined,
      ),
    ).toBe(true);
  });

  it('preserves ?reason=expired and ?next=... when notifyAuthExpired fires mid-session', async () => {
    setAuthSession('active-token', 3600);
    currentPathname = '/dashboard';

    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(authMeFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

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
});
