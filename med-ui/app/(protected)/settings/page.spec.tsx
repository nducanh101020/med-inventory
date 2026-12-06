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

  it('displays loaded sheet URLs/ranges/constants, blocks non-A range on save, updates via PUT with SWR + auth refresh, and resets via DELETE', async () => {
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

    expect(screen.getByLabelText('Ngày tổng hợp')).toHaveValue('2026-12-06');
    expect(screen.getByLabelText('Link hoặc ID Google Sheet Kho Lẻ')).toHaveValue(
      'https://docs.google.com/spreadsheets/d/retail-default/edit',
    );
    expect(screen.getByText(/Tồn thấp <= 10/i)).toBeInTheDocument();
    expect(screen.getByText(/Cận date đỏ <= 90 ngày/i)).toBeInTheDocument();

    // Inline validation blocks non-A start cell (e.g. B1) without calling PUT
    const fromCellInput = screen.getByLabelText('Từ ô bảng tổng hợp Kho Lẻ');
    await user.clear(fromCellInput);
    await user.type(fromCellInput, 'B1');
    await user.click(screen.getByRole('button', { name: /lưu cấu hình/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/cột A/i);
    });
    expect(
      fetchSpy.mock.calls.some(([, init]) => init?.method === 'PUT'),
    ).toBe(false);

    // Fix range & update summaryDate + Google Sheet URL -> PUT & refresh auth/SWR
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
    });

    await waitFor(() => {
      expect(screen.getByText('Đang dùng cấu hình KV')).toBeInTheDocument();
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/auth/me?refresh=true',
        expect.anything(),
      );
    });
    expect(cacheMap.get('["retail-warehouse","sess",""]')?.data).toBeUndefined();

    // Switch to Kho Chính tab -> verifies tab fields render cleanly
    await user.click(screen.getByRole('tab', { name: 'Kho Chính' }));
    expect(
      screen.getByLabelText('Link hoặc ID Google Sheet Kho Chính'),
    ).toHaveValue('https://docs.google.com/spreadsheets/d/main-default/edit');

    // Reset to defaults via DELETE -> restores Mặc định hệ thống & refreshes permissions
    await user.click(
      screen.getByRole('button', { name: /khôi phục mặc định/i }),
    );
    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(([, init]) => init?.method === 'DELETE'),
      ).toBe(true);
      expect(screen.getByText('Mặc định hệ thống')).toBeInTheDocument();
    });
  });
});
