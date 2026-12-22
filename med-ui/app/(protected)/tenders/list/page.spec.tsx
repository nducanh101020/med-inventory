import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TendersListPage from '@/app/(protected)/tenders/list/page';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, setAuthSession } from '@/lib/auth/token-store';
import type { AuthMeResponse } from '@/services/types';

const authMeFixture: AuthMeResponse = {
  user: { sub: 'sub-1', email: 'duocsi@hospital.vn', name: 'Dược sĩ' },
  permissions: {
    retailWarehouse: { status: 'granted', spreadsheetId: 'retail-1' },
    mainWarehouse: { status: 'granted', spreadsheetId: 'main-1' },
    tenders: { status: 'granted', spreadsheetId: 'vtth-default-sheet' },
    chemicalTenders: {
      status: 'denied',
      spreadsheetId: '',
      reason: 'NOT_CONFIGURED',
    },
  },
  tenderSources: [
    {
      id: 'goi-vtth-2027',
      name: 'Gói VTTH Chuyên khoa 2027',
      formatPreset: 'vtth',
      spreadsheetId: 'sheet-custom-vtth',
      pinnedToSidebar: true,
      permission: { status: 'granted', spreadsheetId: 'sheet-custom-vtth' },
    },
    {
      id: 'sinh-pham-2027',
      name: 'Sinh phẩm XN 2027',
      formatPreset: 'hcxn',
      spreadsheetId: 'sheet-custom-hcxn',
      pinnedToSidebar: false,
      permission: {
        status: 'denied',
        spreadsheetId: 'sheet-custom-hcxn',
        reason: 'FORBIDDEN',
      },
    },
  ],
};

function renderTendersListPage() {
  const cacheMap = new Map<string, { data?: unknown }>();
  return render(
    <SWRConfig value={{ provider: () => cacheMap, dedupingInterval: 0 }}>
      <AuthProvider>
        <TendersListPage />
      </AuthProvider>
    </SWRConfig>,
  );
}

describe('/tenders/list read-only centralized tender sources list', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api/v1');
    vi.stubEnv(
      'NEXT_PUBLIC_GOOGLE_CLIENT_ID',
      'client-id.apps.googleusercontent.com',
    );
    setAuthSession('valid-token', 3600);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
    vi.unstubAllEnvs();
  });

  it('renders built-in VTTH & HCXN plus custom tenderSources with statuses, Google Sheet links, detail links, and strictly NO Add/Edit/Delete controls', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(authMeFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    renderTendersListPage();

    await waitFor(() => {
      expect(
        screen.getByText('Gói VTTH Chuyên khoa 2027'),
      ).toBeInTheDocument();
    });

    // Built-in modules + custom sources all render
    const vtthRow = screen
      .getByText('Vật tư tiêu hao (VTTH)')
      .closest('tr') as HTMLElement;
    const hcxnRow = screen
      .getByText('Hóa chất xét nghiệm (HCXN)')
      .closest('tr') as HTMLElement;
    const customVtthRow = screen
      .getByText('Gói VTTH Chuyên khoa 2027')
      .closest('tr') as HTMLElement;
    const customHcxnRow = screen
      .getByText('Sinh phẩm XN 2027')
      .closest('tr') as HTMLElement;

    expect(within(vtthRow).getByText('Mặc định')).toBeInTheDocument();
    expect(within(vtthRow).getByText('VTTH')).toBeInTheDocument();
    expect(within(vtthRow).getByText('Có quyền')).toBeInTheDocument();
    expect(
      within(vtthRow).getByRole('link', { name: /google sheet/i }),
    ).toHaveAttribute(
      'href',
      'https://docs.google.com/spreadsheets/d/vtth-default-sheet/edit',
    );
    expect(
      within(vtthRow).getByRole('link', { name: /mở chi tiết/i }),
    ).toHaveAttribute('href', '/tenders');

    expect(within(hcxnRow).getByText('Mặc định')).toBeInTheDocument();
    expect(within(hcxnRow).getByText('HCXN')).toBeInTheDocument();
    expect(within(hcxnRow).getByText('Chưa cấu hình')).toBeInTheDocument();
    expect(
      within(hcxnRow).queryByRole('link', { name: /google sheet/i }),
    ).not.toBeInTheDocument();
    expect(
      within(hcxnRow).getByRole('link', { name: /mở chi tiết/i }),
    ).toHaveAttribute('href', '/tenders/chemicals');

    expect(within(customVtthRow).getByText('VTTH')).toBeInTheDocument();
    expect(within(customVtthRow).getByText('Có quyền')).toBeInTheDocument();
    expect(
      within(customVtthRow).getByRole('link', { name: /google sheet/i }),
    ).toHaveAttribute(
      'href',
      'https://docs.google.com/spreadsheets/d/sheet-custom-vtth/edit',
    );
    expect(
      within(customVtthRow).getByRole('link', { name: /mở chi tiết/i }),
    ).toHaveAttribute('href', '/tenders/custom?source=goi-vtth-2027');

    expect(within(customHcxnRow).getByText('HCXN')).toBeInTheDocument();
    expect(within(customHcxnRow).getByText('Bị khóa')).toBeInTheDocument();
    expect(
      within(customHcxnRow).getByRole('link', { name: /mở chi tiết/i }),
    ).toHaveAttribute('href', '/tenders/custom?source=sinh-pham-2027');

    // Strictly read-only: no Add, Edit, or Delete buttons
    expect(
      screen.queryByRole('button', { name: /thêm|tạo mới|sửa|chỉnh sửa|xóa/i }),
    ).not.toBeInTheDocument();
  });

  it('filters sources by accent-insensitive search, format preset, and permission status, and refreshes permissions via ?refresh=true', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(authMeFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderTendersListPage();

    await waitFor(() => {
      expect(
        screen.getByText('Gói VTTH Chuyên khoa 2027'),
      ).toBeInTheDocument();
    });

    // Search accent-insensitively
    const searchInput = screen.getByPlaceholderText(/tìm theo tên nguồn/i);
    await user.type(searchInput, 'chuyen khoa');
    expect(
      screen.getByText('Gói VTTH Chuyên khoa 2027'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Sinh phẩm XN 2027')).not.toBeInTheDocument();

    await user.clear(searchInput);

    // Filter by format preset HCXN
    await user.selectOptions(
      screen.getByLabelText(/lọc theo mẫu định dạng/i),
      'hcxn',
    );
    expect(
      screen.getByText('Hóa chất xét nghiệm (HCXN)'),
    ).toBeInTheDocument();
    expect(screen.getByText('Sinh phẩm XN 2027')).toBeInTheDocument();
    expect(
      screen.queryByText('Vật tư tiêu hao (VTTH)'),
    ).not.toBeInTheDocument();

    // Filter by permission status: locked
    await user.selectOptions(
      screen.getByLabelText(/lọc theo trạng thái quyền/i),
      'locked',
    );
    expect(screen.getByText('Sinh phẩm XN 2027')).toBeInTheDocument();
    expect(
      screen.queryByText('Hóa chất xét nghiệm (HCXN)'),
    ).not.toBeInTheDocument();

    // Refresh permissions
    await user.click(screen.getByRole('button', { name: /kiểm tra lại quyền/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/auth/me?refresh=true',
        expect.anything(),
      );
    });
  });
});
