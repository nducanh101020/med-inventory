import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SettingsPage from '@/app/(protected)/settings/page';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, setAuthSession } from '@/lib/auth/token-store';
import type { AuthMeResponse, SheetSettingsResponse } from '@/services/types';

const defaultSettingsFixture: SheetSettingsResponse = {
  source: 'env-default',
  updatedAt: null,
  summaryDate: '2026-12-06',
  sheets: {
    retailWarehouse: {
      spreadsheetId: 'retail-default',
      url: 'https://docs.google.com/spreadsheets/d/retail-default/edit',
      summaryRange: 'XNT_KHOLE!A1:Z',
      historyRange: 'nhap_su_dung kho le!A1:O',
    },
    mainWarehouse: {
      spreadsheetId: 'main-default',
      url: 'https://docs.google.com/spreadsheets/d/main-default/edit',
      summaryRange: 'TongHop!A1:K',
      inboundRange: 'NhapKho!A1:L',
      outboundRange: 'XuatKho!A1:L',
    },
    tenders: {
      spreadsheetId: 'tenders-default',
      url: 'https://docs.google.com/spreadsheets/d/tenders-default/edit',
      contractsRange: 'Thông tin gói thầu!A1:S',
      itemsRange: 'Ban nhap thong tin VTTH!A1:N',
    },
    chemicalTenders: {
      spreadsheetId: 'hcxn-default',
      url: 'https://docs.google.com/spreadsheets/d/hcxn-default/edit',
      contractsRange: 'Thông tin gói thầu!A1:T',
      itemsRange: 'Ban nhap thong tin HCXN!A1:U',
    },
  },
  constants: {
    lowStockThreshold: 10,
    criticalExpiryDays: 90,
    warningExpiryDays: 180,
    cacheTtlMs: 90_000,
    defaultDepartments: ['Khoa Khám bệnh', 'Khoa Nội'],
    noteBadges: ['Da liễu', 'RHM', 'TMH', 'Tủ trực'],
  },
};

// Cấu hình đang áp dụng có ô range `DM_VatTu` đã lưu.
// (`defaultSettingsFixture` cố tình KHÔNG có `catalogRange` — đại diện cho
// cấu hình đã lưu từ trước khi có ô này.)
const catalogSettingsFixture: SheetSettingsResponse = {
  ...defaultSettingsFixture,
  sheets: {
    ...defaultSettingsFixture.sheets,
    mainWarehouse: {
      ...defaultSettingsFixture.sheets.mainWarehouse,
      catalogRange: 'DM_VatTu!A2:M',
    },
  },
};

const updatedSettingsFixture: SheetSettingsResponse = {
  ...defaultSettingsFixture,
  source: 'kv',
  updatedAt: '2026-12-06T05:00:00.000Z',
  summaryDate: '2026-12-31',
  sheets: {
    ...defaultSettingsFixture.sheets,
    retailWarehouse: {
      spreadsheetId: 'retail-kv-99',
      url: 'https://docs.google.com/spreadsheets/d/retail-kv-99/edit',
      summaryRange: 'XNT_KHOLE!A3:Z500',
      historyRange: 'nhap_su_dung kho le!A1:O',
    },
  },
};

const authMeFixture: AuthMeResponse = {
  user: { sub: 'sub-1', email: 'duocsi@hospital.vn', name: 'Dược sĩ' },
  permissions: {
    tenders: { status: 'granted', spreadsheetId: 'tenders-default' },
    retailWarehouse: { status: 'granted', spreadsheetId: 'retail-default' },
    mainWarehouse: { status: 'granted', spreadsheetId: 'main-default' },
  },
};

function renderSettingsPage(
  cacheMap = new Map<string, { data?: unknown }>(),
) {
  cacheMap.set('["retail-warehouse","sess",""]', {
    data: { status: 'OK', items: [] },
  });

  return {
    cacheMap,
    ...render(
      <SWRConfig value={{ provider: () => cacheMap, dedupingInterval: 0 }}>
        <AuthProvider>
          <SettingsPage />
        </AuthProvider>
      </SWRConfig>,
    ),
  };
}

describe('/settings dynamic sheet config page', () => {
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

  it('shows immediate inline validation, switches to invalid hidden tab on submit, and displays updatedAt', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    expect(screen.getByText('Chưa có cập nhật KV')).toBeInTheDocument();
    expect(screen.getByLabelText('Ngày tổng hợp')).toHaveValue('2026-12-06');
    expect(
      screen.getByLabelText('Link hoặc ID Google Sheet Kho Lẻ'),
    ).toHaveValue('https://docs.google.com/spreadsheets/d/retail-default/edit');
    expect(screen.getByText(/Tồn thấp <= 10/i)).toBeInTheDocument();

    // Tab Hóa chất XN (HCXN) renders and lets user inspect HCXN ranges
    await user.click(screen.getByRole('tab', { name: /hóa chất xn \(hcxn\)/i }));
    expect(
      screen.getByLabelText('Link hoặc ID Google Sheet Hóa chất XN'),
    ).toHaveValue('https://docs.google.com/spreadsheets/d/hcxn-default/edit');
    expect(screen.getByLabelText('Tên tab HCXN')).toHaveValue(
      'Ban nhap thong tin HCXN',
    );
    await user.click(screen.getByRole('tab', { name: 'Kho Lẻ' }));

    // Immediate inline feedback appears as soon as column A rule is violated
    const retailFrom = screen.getByLabelText('Từ ô bảng tổng hợp Kho Lẻ');
    await user.clear(retailFrom);
    await user.type(retailFrom, 'B1');
    expect(screen.getByRole('alert')).toHaveTextContent(/cột A/i);

    await user.clear(retailFrom);
    await user.type(retailFrom, 'A1');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // Introduce invalid range on Kho Chính tab, switch back to Kho Lẻ, then click Save -> auto-switches to Kho Chính
    await user.click(screen.getByRole('tab', { name: 'Kho Chính' }));
    const mainFrom = screen.getByLabelText('Từ ô TongHop Kho Chính');
    await user.clear(mainFrom);
    await user.type(mainFrom, 'C2');

    await user.click(screen.getByRole('tab', { name: 'Kho Lẻ' }));
    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));

    await waitFor(() => {
      expect(
        screen.getByLabelText('Từ ô TongHop Kho Chính'),
      ).toBeInTheDocument();
    });
    expect(
      fetchSpy.mock.calls.some(([, init]) => init?.method === 'PUT'),
    ).toBe(false);
  });

  it('saves via PUT, shows KV badge + updatedAt, purges SWR cache, refreshes /auth/me, and resets via DELETE', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(authMeFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/settings/sheets') && method === 'PUT') {
        return new Response(JSON.stringify(updatedSettingsFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/settings/sheets') && method === 'DELETE') {
        return new Response(JSON.stringify(defaultSettingsFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    const { cacheMap } = renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    const fromCellInput = screen.getByLabelText('Từ ô bảng tổng hợp Kho Lẻ');
    await user.clear(fromCellInput);
    await user.type(fromCellInput, 'A3');

    const toCellInput = screen.getByLabelText('Đến ô bảng tổng hợp Kho Lẻ');
    await user.clear(toCellInput);
    await user.type(toCellInput, 'Z500');

    const urlInput = screen.getByLabelText('Link hoặc ID Google Sheet Kho Lẻ');
    await user.clear(urlInput);
    await user.type(
      urlInput,
      'https://docs.google.com/spreadsheets/d/retail-kv-99/edit',
    );

    const dateInput = screen.getByLabelText('Ngày tổng hợp');
    await user.clear(dateInput);
    await user.type(dateInput, '2026-12-31');

    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));

    await waitFor(() => {
      expect(screen.getByText('Đang dùng cấu hình KV')).toBeInTheDocument();
    });

    const putCall = fetchSpy.mock.calls.find(
      ([, init]) => init?.method === 'PUT',
    );
    expect(putCall).toBeDefined();
    const parsedBody = JSON.parse(String(putCall?.[1]?.body));
    expect(parsedBody.summaryDate).toBe('2026-12-31');
    expect(parsedBody.sheets.retailWarehouse).toEqual({
      spreadsheetLinkOrId:
        'https://docs.google.com/spreadsheets/d/retail-kv-99/edit',
      summaryRange: 'XNT_KHOLE!A3:Z500',
      historyRange: 'nhap_su_dung kho le!A1:O',
    });
    expect(screen.getByText(/Cập nhật:/i)).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.example.test/api/v1/auth/me?refresh=true',
      expect.anything(),
    );
    expect(cacheMap.get('["retail-warehouse","sess",""]')?.data).toBeUndefined();

    await user.click(
      screen.getByRole('button', { name: /khôi phục mặc định/i }),
    );
    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });
    expect(
      fetchSpy.mock.calls.some(([, init]) => init?.method === 'DELETE'),
    ).toBe(true);
  });

  it('recovers from initial GET error and surfaces PUT failure alert', async () => {
    let settingsGetCount = 0;
    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(authMeFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/settings/sheets') && method === 'PUT') {
        return new Response(JSON.stringify({ message: 'KV write rejected' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      settingsGetCount += 1;
      if (settingsGetCount === 1) {
        throw new Error('Settings API unreachable');
      }
      return new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(
        screen.getByText('Không thể tải cấu hình Sheet'),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /thử lại/i }));
    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('KV write rejected');
    });
  });

  it('shows the DM_VatTu catalog range slot with the default range when the saved config predates it', async () => {
    // `defaultSettingsFixture` không có `catalogRange` → API đã lưu từ trước
    // khi có ô range này.
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: 'Kho Chính' }));

    expect(screen.getByLabelText('Tên tab DM_VatTu')).toHaveValue('DM_VatTu');
    expect(screen.getByLabelText('Từ ô DM_VatTu')).toHaveValue('A1');
    expect(screen.getByLabelText('Đến ô DM_VatTu')).toHaveValue('K');
  });

  it('shows the DM_VatTu catalog range slot with the range currently in effect', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(catalogSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: 'Kho Chính' }));

    expect(screen.getByLabelText('Tên tab DM_VatTu')).toHaveValue('DM_VatTu');
    expect(screen.getByLabelText('Từ ô DM_VatTu')).toHaveValue('A2');
    expect(screen.getByLabelText('Đến ô DM_VatTu')).toHaveValue('M');
  });

  it('sends the DM_VatTu catalog range in the update payload', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(authMeFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/settings/sheets') && method === 'PUT') {
        return new Response(
          JSON.stringify({
            ...catalogSettingsFixture,
            source: 'kv',
            updatedAt: '2026-12-06T05:00:00.000Z',
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }
      return new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: 'Kho Chính' }));
    const catalogTo = screen.getByLabelText('Đến ô DM_VatTu');
    await user.clear(catalogTo);
    await user.type(catalogTo, 'M');

    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));
    await waitFor(() => {
      expect(screen.getByText('Đang dùng cấu hình KV')).toBeInTheDocument();
    });

    const putCall = fetchSpy.mock.calls.find(
      ([, init]) => init?.method === 'PUT',
    );
    expect(putCall).toBeDefined();
    const parsedBody = JSON.parse(String(putCall?.[1]?.body));
    expect(parsedBody.sheets.mainWarehouse).toEqual({
      spreadsheetLinkOrId:
        'https://docs.google.com/spreadsheets/d/main-default/edit',
      summaryRange: 'TongHop!A1:K',
      inboundRange: 'NhapKho!A1:L',
      outboundRange: 'XuatKho!A1:L',
      catalogRange: 'DM_VatTu!A1:M',
    });
  });

  it('blocks saving when the DM_VatTu catalog range is missing', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: 'Kho Chính' }));
    await user.clear(screen.getByLabelText('Tên tab DM_VatTu'));

    const alertTexts = () =>
      screen
        .getAllByRole('alert')
        .map((node) => node.textContent ?? '')
        .join(' | ');
    expect(alertTexts()).toMatch(/không được để trống/i);

    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));

    expect(alertTexts()).toMatch(/DM_VatTu/);
    expect(
      fetchSpy.mock.calls.some(([, init]) => init?.method === 'PUT'),
    ).toBe(false);
  });

  it('blocks saving when the DM_VatTu catalog range is malformed', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: 'Kho Chính' }));
    const catalogFrom = screen.getByLabelText('Từ ô DM_VatTu');
    await user.clear(catalogFrom);
    await user.type(catalogFrom, 'C2');

    const alertTexts = () =>
      screen
        .getAllByRole('alert')
        .map((node) => node.textContent ?? '')
        .join(' | ');
    expect(alertTexts()).toMatch(/cột A/i);

    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));

    expect(alertTexts()).toMatch(/DM_VatTu/);
    expect(
      fetchSpy.mock.calls.some(([, init]) => init?.method === 'PUT'),
    ).toBe(false);
  });

  it('allows saving when one or all fixed module Google Sheet links are empty and falls back empty ranges for unconfigured modules', async () => {
    const emptyLinksResponse: SheetSettingsResponse = {
      ...defaultSettingsFixture,
      source: 'kv',
      updatedAt: '2026-12-06T06:00:00.000Z',
      sheets: {
        retailWarehouse: {
          spreadsheetId: '',
          url: '',
          summaryRange: 'XNT_KHOLE!A1:Z',
          historyRange: 'nhap_su_dung kho le!A1:O',
        },
        mainWarehouse: {
          spreadsheetId: '',
          url: '',
          summaryRange: 'TongHop!A1:K',
          inboundRange: 'NhapKho!A1:L',
          outboundRange: 'XuatKho!A1:L',
          catalogRange: 'DM_VatTu!A1:K',
        },
        tenders: {
          spreadsheetId: '',
          url: '',
          contractsRange: 'Thông tin gói thầu!A1:S',
          itemsRange: 'Ban nhap thong tin VTTH!A1:N',
        },
        chemicalTenders: {
          spreadsheetId: '',
          url: '',
          contractsRange: 'Thông tin gói thầu!A1:T',
          itemsRange: 'Ban nhap thong tin HCXN!A1:U',
        },
      },
    };

    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(authMeFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/settings/sheets') && method === 'PUT') {
        return new Response(JSON.stringify(emptyLinksResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    // Clear Kho Lẻ link and its summary tab (since unconfigured, tab falls back safely)
    await user.clear(screen.getByLabelText('Link hoặc ID Google Sheet Kho Lẻ'));
    await user.clear(screen.getByLabelText('Tên tab bảng tổng hợp Kho Lẻ'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // Clear Kho Chính link
    await user.click(screen.getByRole('tab', { name: 'Kho Chính' }));
    await user.clear(
      screen.getByLabelText('Link hoặc ID Google Sheet Kho Chính'),
    );

    // Clear Thầu & Tiếp Liệu (VTTH) link
    await user.click(screen.getByRole('tab', { name: /thầu & tiếp liệu/i }));
    await user.clear(
      screen.getByLabelText('Link hoặc ID Google Sheet Thầu & Tiếp Liệu'),
    );

    // Clear Hóa chất XN (HCXN) link
    await user.click(screen.getByRole('tab', { name: /hóa chất xn \(hcxn\)/i }));
    await user.clear(
      screen.getByLabelText('Link hoặc ID Google Sheet Hóa chất XN'),
    );

    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));

    await waitFor(() => {
      expect(screen.getByText('Đang dùng cấu hình KV')).toBeInTheDocument();
    });

    const putCall = fetchSpy.mock.calls.find(
      ([, init]) => init?.method === 'PUT',
    );
    expect(putCall).toBeDefined();
    const parsedBody = JSON.parse(String(putCall?.[1]?.body));
    expect(parsedBody.sheets.retailWarehouse).toEqual({
      spreadsheetLinkOrId: '',
      summaryRange: 'XNT_KHOLE!A1:Z',
      historyRange: 'nhap_su_dung kho le!A1:O',
    });
    expect(parsedBody.sheets.mainWarehouse.spreadsheetLinkOrId).toBe('');
    expect(parsedBody.sheets.tenders.spreadsheetLinkOrId).toBe('');
    expect(parsedBody.sheets.chemicalTenders.spreadsheetLinkOrId).toBe('');
  });

  it('adds a custom tenderSource in Nguồn Thầu mở rộng, auto-fills preset ranges on VTTH/HCXN change, toggles Ghim lên Sidebar, saves via PUT, and refreshes /auth/me', async () => {
    const savedWithCustomSource: SheetSettingsResponse = {
      ...defaultSettingsFixture,
      source: 'kv',
      updatedAt: '2026-12-20T08:00:00.000Z',
      sheets: {
        ...defaultSettingsFixture.sheets,
        tenderSources: [
          {
            id: 'sinh-pham-2027',
            name: 'Sinh phẩm 2027',
            formatPreset: 'hcxn',
            spreadsheetId: 'sheet-sp-2027',
            url: 'https://docs.google.com/spreadsheets/d/sheet-sp-2027/edit',
            contractsRange: 'Thông tin gói thầu!A2:T120',
            itemsRange: 'Ban nhap thong tin HCXN!A1:U',
            pinnedToSidebar: true,
          },
        ],
      },
    };

    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(authMeFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/settings/sheets') && method === 'PUT') {
        return new Response(JSON.stringify(savedWithCustomSource), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: /nguồn thầu mở rộng/i }));
    await user.click(screen.getByRole('button', { name: /thêm nguồn thầu/i }));

    await user.type(screen.getByLabelText(/tên nguồn thầu 1/i), 'Sinh phẩm 2027');
    expect(screen.getByLabelText(/mã định danh 1/i)).toHaveValue('sinh-pham-2027');

    // Default preset is VTTH -> switching to HCXN auto-fills HCXN default ranges
    expect(screen.getByLabelText(/tên tab danh mục nguồn 1/i)).toHaveValue(
      'Ban nhap thong tin VTTH',
    );
    expect(screen.getByLabelText(/đến ô danh mục nguồn 1/i)).toHaveValue('AA');
    await user.selectOptions(
      screen.getByLabelText(/mẫu định dạng nguồn 1/i),
      'hcxn',
    );
    expect(screen.getByLabelText(/tên tab danh mục nguồn 1/i)).toHaveValue(
      'Ban nhap thong tin HCXN',
    );
    expect(screen.getByLabelText(/đến ô gói thầu nguồn 1/i)).toHaveValue('T');

    // Ranges remain editable after auto-fill
    const contractsFrom = screen.getByLabelText(/từ ô gói thầu nguồn 1/i);
    await user.clear(contractsFrom);
    await user.type(contractsFrom, 'A2');
    const contractsTo = screen.getByLabelText(/đến ô gói thầu nguồn 1/i);
    await user.clear(contractsTo);
    await user.type(contractsTo, 'T120');

    await user.type(
      screen.getByLabelText(/link hoặc id google sheet nguồn 1/i),
      'https://docs.google.com/spreadsheets/d/sheet-sp-2027/edit',
    );

    await user.click(screen.getByRole('checkbox', { name: /ghim lên sidebar/i }));
    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));

    await waitFor(() => {
      expect(screen.getByText('Đang dùng cấu hình KV')).toBeInTheDocument();
    });

    const putCall = fetchSpy.mock.calls.find(
      ([, init]) => init?.method === 'PUT',
    );
    expect(putCall).toBeDefined();
    const parsedBody = JSON.parse(String(putCall?.[1]?.body));
    expect(parsedBody.sheets.tenderSources).toEqual([
      {
        id: 'sinh-pham-2027',
        name: 'Sinh phẩm 2027',
        formatPreset: 'hcxn',
        spreadsheetLinkOrId:
          'https://docs.google.com/spreadsheets/d/sheet-sp-2027/edit',
        contractsRange: 'Thông tin gói thầu!A2:T120',
        itemsRange: 'Ban nhap thong tin HCXN!A1:U',
        pinnedToSidebar: true,
      },
    ]);
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.example.test/api/v1/auth/me?refresh=true',
      expect.anything(),
    );
  });

  it('edits and deletes existing tenderSources while keeping persisted id immutable, and validates required fields before PUT', async () => {
    const withExistingSources: SheetSettingsResponse = {
      ...defaultSettingsFixture,
      source: 'kv',
      updatedAt: '2026-12-20T08:00:00.000Z',
      sheets: {
        ...defaultSettingsFixture.sheets,
        tenderSources: [
          {
            id: 'vtth-2027',
            name: 'VTTH 2027',
            formatPreset: 'vtth',
            spreadsheetId: 'sheet-vtth-2027',
            url: 'https://docs.google.com/spreadsheets/d/sheet-vtth-2027/edit',
            contractsRange: 'Thông tin gói thầu!A1:S',
            itemsRange: 'Ban nhap thong tin VTTH!A1:N',
            pinnedToSidebar: false,
          },
          {
            id: 'to-delete',
            name: 'Nguồn cũ cần xóa',
            formatPreset: 'hcxn',
            spreadsheetId: 'sheet-old',
            url: 'https://docs.google.com/spreadsheets/d/sheet-old/edit',
            contractsRange: 'Thông tin gói thầu!A1:T',
            itemsRange: 'Ban nhap thong tin HCXN!A1:U',
            pinnedToSidebar: true,
          },
        ],
      },
    };

    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.includes('/auth/me')) {
        return new Response(JSON.stringify(authMeFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/settings/sheets') && method === 'PUT') {
        return new Response(JSON.stringify(withExistingSources), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(withExistingSources), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Đang dùng cấu hình KV')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: /nguồn thầu mở rộng/i }));

    // Persisted ID is read-only / disabled
    expect(screen.getByLabelText(/mã định danh 1/i)).toBeDisabled();

    // Edit first source name & pin, delete second source
    const nameInput = screen.getByLabelText(/tên nguồn thầu 1/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'VTTH Chuyên khoa 2027');
    await user.click(
      screen.getByRole('checkbox', { name: /ghim lên sidebar.*vtth/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /xóa nguồn.*nguồn cũ cần xóa/i }),
    );
    expect(
      screen.queryByLabelText(/tên nguồn thầu 2/i),
    ).not.toBeInTheDocument();

    // Clearing Google Sheet link of remaining custom source blocks PUT with validation alert
    const linkInput = screen.getByLabelText(/link hoặc id google sheet nguồn 1/i);
    await user.clear(linkInput);
    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/link hoặc id/i);
    expect(
      fetchSpy.mock.calls.some(([, init]) => init?.method === 'PUT'),
    ).toBe(false);

    // Restore valid link and save
    await user.type(linkInput, 'sheet-vtth-2027-v2');
    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));

    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(([, init]) => init?.method === 'PUT'),
      ).toBe(true);
    });

    const putCall = fetchSpy.mock.calls.find(
      ([, init]) => init?.method === 'PUT',
    );
    const parsedBody = JSON.parse(String(putCall?.[1]?.body));
    expect(parsedBody.sheets.tenderSources).toEqual([
      {
        id: 'vtth-2027',
        name: 'VTTH Chuyên khoa 2027',
        formatPreset: 'vtth',
        spreadsheetLinkOrId: 'sheet-vtth-2027-v2',
        contractsRange: 'Thông tin gói thầu!A1:S',
        itemsRange: 'Ban nhap thong tin VTTH!A1:N',
        pinnedToSidebar: true,
      },
    ]);
  });

  it('saves custom BC_SU_DUNG_CAC_KHOA_KHO_CHINH link and AA1:AF range under Kho Chính', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      if (url.includes('/settings/sheets') && init?.method === 'PUT') {
        const body = JSON.parse(String(init.body));
        return new Response(
          JSON.stringify({
            ...defaultSettingsFixture,
            source: 'kv',
            updatedAt: '2026-12-26T10:00:00.000Z',
            sheets: {
              ...defaultSettingsFixture.sheets,
              mainWarehouse: {
                ...defaultSettingsFixture.sheets.mainWarehouse,
                departmentUsageSpreadsheetId:
                  '1MQ-z01_0atDbBD-y67lmwyrd7Hq-y8Dve5xVhfK8ons',
                departmentUsageRange: body.sheets.mainWarehouse.departmentUsageRange,
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: 'Kho Chính' }));
    const linkInput = screen.getByLabelText(
      'Link hoặc ID Google Sheet Tình hình sử dụng khoa phòng',
    );
    await user.type(
      linkInput,
      'https://docs.google.com/spreadsheets/d/1MQ-z01_0atDbBD-y67lmwyrd7Hq-y8Dve5xVhfK8ons/edit',
    );
    const fromCell = screen.getByLabelText('Từ ô BC_SU_DUNG_CAC_KHOA_KHO_CHINH');
    await user.clear(fromCell);
    await user.type(fromCell, 'AA2');

    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));
    await waitFor(() => {
      expect(screen.getByText('Đang dùng cấu hình KV')).toBeInTheDocument();
    });

    const putCall = fetchSpy.mock.calls.find(
      ([, init]) => init?.method === 'PUT',
    );
    const parsedBody = JSON.parse(String(putCall?.[1]?.body));
    expect(parsedBody.sheets.mainWarehouse).toMatchObject({
      departmentUsageSpreadsheetLinkOrId:
        'https://docs.google.com/spreadsheets/d/1MQ-z01_0atDbBD-y67lmwyrd7Hq-y8Dve5xVhfK8ons/edit',
      departmentUsageRange: 'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA2:AF',
    });
  });

  it('allows configuring orderConfirmation Google Sheet link and range and submits it in PUT /settings/sheets', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      if (url.includes('/settings/sheets') && init?.method === 'PUT') {
        const body = JSON.parse(String(init.body));
        return new Response(
          JSON.stringify({
            ...defaultSettingsFixture,
            source: 'kv',
            updatedAt: '2026-12-27T02:00:00.000Z',
            sheets: {
              ...defaultSettingsFixture.sheets,
              orderConfirmation: {
                spreadsheetId: 'confirm-sheet-123',
                url: 'https://docs.google.com/spreadsheets/d/confirm-sheet-123/edit',
                range: body.sheets.orderConfirmation.range,
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify(defaultSettingsFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderSettingsPage();

    await waitFor(() => {
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: 'Xác nhận gọi hàng' }));
    await user.type(
      screen.getByLabelText('Link hoặc ID Google Sheet Xác nhận gọi hàng'),
      'https://docs.google.com/spreadsheets/d/confirm-sheet-123/edit',
    );
    const tabInput = screen.getByLabelText('Tên tab Xác nhận gọi hàng');
    await user.clear(tabInput);
    await user.type(tabInput, 'NhatKyGoiHang');

    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));
    await waitFor(() => {
      expect(screen.getByText('Đang dùng cấu hình KV')).toBeInTheDocument();
    });

    const putCall = fetchSpy.mock.calls.find(
      ([, init]) => init?.method === 'PUT',
    );
    const parsedBody = JSON.parse(String(putCall?.[1]?.body));
    expect(parsedBody.sheets.orderConfirmation).toEqual({
      spreadsheetLinkOrId:
        'https://docs.google.com/spreadsheets/d/confirm-sheet-123/edit',
      range: 'NhatKyGoiHang!A1:N',
    });
  });
});
