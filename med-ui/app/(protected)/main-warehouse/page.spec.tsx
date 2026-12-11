import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MainWarehousePage from '@/app/(protected)/main-warehouse/page';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, setAuthSession } from '@/lib/auth/token-store';
import type {
  MainHistoryResponse,
  MainWarehouseResponse,
} from '@/services/types';

const toFileMock = vi.fn().mockResolvedValue(undefined);
const writeXlsxMock = vi.fn(() => ({
  toFile: toFileMock,
  toBlob: vi.fn(),
}));

vi.mock('write-excel-file/browser', () => ({
  default: writeXlsxMock,
}));

const mainOkFixture: Extract<MainWarehouseResponse, { status: 'OK' }> = {
  status: 'OK',
  items: [
    {
      maVt: 'BỘ 001',
      tenDungChung: 'Bộ đặt nội khí quản chuẩn',
      tenThuongMai: 'Endotracheal Kit A',
      specification: 'Size 7.0',
      unit: 'Bộ',
      openingQty: 50,
      inboundQty: 20,
      outboundQty: 65,
      closingQty: 5,
      closingValueVnd: 750000,
      contractNumber: 'HD-MAIN-01',
      nearestInboundExpiry: '2027-01-15',
      daysUntilExpiry: 43,
      expiryAlertStatus: 'CRITICAL_3M',
      stockStatus: 'LOW_STOCK',
    },
    {
      maVt: '0045',
      tenDungChung: 'Găng tay phẫu thuật tiệt trùng',
      tenThuongMai: 'Glove Pro',
      specification: 'Size M',
      unit: 'Đôi',
      openingQty: 1000,
      inboundQty: 0,
      outboundQty: 1000,
      closingQty: 0,
      closingValueVnd: 0,
      contractNumber: 'HD-MAIN-02',
      nearestInboundExpiry: '2050-12-31',
      daysUntilExpiry: null,
      expiryAlertStatus: 'NONE_LONG_TERM',
      stockStatus: 'OUT_OF_STOCK',
    },
  ],
  kpis: {
    totalItems: 2,
    totalClosingValueVnd: 750000,
    expiredCount: 0,
    critical3mCount: 1,
    warning6mCount: 0,
    outOfStockCount: 1,
    lowStockCount: 1,
  },
  meta: {
    spreadsheetId: 'sheet-main-id',
    cachedAt: '2026-12-05T08:00:00.000Z',
  },
};

function buildHistoryFixture(maVt: string): Extract<MainHistoryResponse, { status: 'OK' }> {
  return {
    status: 'OK',
    maVt,
    item:
      mainOkFixture.items.find((item) => item.maVt === maVt) ??
      mainOkFixture.items[0],
    inboundReceipts: [
      {
        stt: 1,
        date: '2026-11-10',
        rawDate: '10/11/2026',
        invoiceNo: 'HD001',
        voucherNo: 'PN001',
        maVt,
        itemName: 'Bộ đặt nội khí quản chuẩn',
        lotNumber: '0098-A',
        expiryDate: '2027-01-15',
        rawExpiryDate: '15/01/2027',
        quantity: 20,
        unitPriceVnd: 150000,
        totalValueVnd: 3000000,
        unit: 'Bộ',
      },
    ],
    outboundDispatches: [
      {
        stt: 1,
        date: '2026-11-20',
        rawDate: '20/11/2026',
        voucherNo: 'PX009',
        maVt,
        itemName: 'Bộ đặt nội khí quản chuẩn',
        category: 'Vật tư',
        department: 'Khoa Cấp Cứu',
        unit: 'Bộ',
        quantity: 10,
        unitPriceVnd: 150000,
        totalValueVnd: 1500000,
        note: 'Cấp cứu đêm',
      },
    ],
    totals: {
      inboundCount: 1,
      totalInboundQty: 20,
      totalInboundValueVnd: 3000000,
      outboundCount: 1,
      totalOutboundQty: 10,
      totalOutboundValueVnd: 1500000,
    },
    meta: {
      spreadsheetId: 'sheet-main-id',
      cachedAt: '2026-12-05T08:00:00.000Z',
    },
  };
}

function renderMainScreen() {
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <AuthProvider>
        <MainWarehousePage />
      </AuthProvider>
    </SWRConfig>,
  );
}

describe('/main-warehouse Screen 3 end-to-end behavior', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api/v1');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'client-id.apps.googleusercontent.com');
    setAuthSession('valid-token', 3600);
    writeXlsxMock.mockClear();
    toFileMock.mockClear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
    vi.unstubAllEnvs();
  });

  it('renders KPIs, expiry/stock filters & sorting, debounced encoded drawer tabs, reset between items, and Text-safe Excel exports', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/0045/history')) {
        return new Response(JSON.stringify(buildHistoryFixture('0045')), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/history')) {
        return new Response(JSON.stringify(buildHistoryFixture('BỘ 001')), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(mainOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderMainScreen();

    await waitFor(() => {
      expect(screen.getByText('Bộ đặt nội khí quản chuẩn')).toBeInTheDocument();
    });

    expect(screen.getAllByText('750.000 đ').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Hết hạn: 0 · Cận ≤ 3T: 1 · 3–6T: 0/i)).toBeInTheDocument();
    expect(screen.getByText(/cận date.*15\/01\/2027.*43 ngày/i)).toBeInTheDocument();

    // Quick sort closing-asc places 0045 (closingQty 0) before BỘ 001 (closingQty 5)
    await user.selectOptions(screen.getByLabelText('Sắp xếp nhanh'), 'closing-asc');
    const bodyRows = screen.getAllByRole('row').slice(1);
    expect(bodyRows[0]).toHaveTextContent('0045');

    // Filter by stock status = OUT_OF_STOCK shows only 0045
    await user.selectOptions(
      screen.getByLabelText('Lọc theo Trạng thái Tồn kho'),
      'OUT_OF_STOCK',
    );
    await waitFor(() => {
      expect(screen.queryByText('Bộ đặt nội khí quản chuẩn')).not.toBeInTheDocument();
      expect(screen.getByText('Găng tay phẫu thuật tiệt trùng')).toBeInTheDocument();
    });

    // Reset, filter by expiry alert = CRITICAL_3M, then accent-insensitive search "bo 001"
    await user.click(screen.getByRole('button', { name: /đặt lại/i }));
    await user.selectOptions(
      screen.getByLabelText('Lọc theo Cảnh báo date'),
      'CRITICAL_3M',
    );
    await user.type(screen.getByRole('textbox', { name: /tìm theo mã vt/i }), 'bo 001');

    await waitFor(() => {
      expect(screen.getByText('Hiển thị 1 kết quả')).toBeInTheDocument();
    });

    // Export main TongHop table forcing Mã VT to Text
    await user.click(screen.getByRole('button', { name: /xuất excel kho chính/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    });
    const [mainSheetData] = writeXlsxMock.mock.calls[0] as unknown as [unknown[][]];
    expect(mainSheetData[1][1]).toEqual({ type: String, value: 'BỘ 001' });

    // Click Tên dùng chung to open drawer and fetch URL-encoded :maVt/history
    await user.click(
      screen.getByRole('button', { name: 'Bộ đặt nội khí quản chuẩn' }),
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/main-warehouse/B%E1%BB%98%20001/history',
        expect.anything(),
      );
      expect(screen.getByRole('dialog')).toHaveAttribute(
        'data-slot',
        'dialog-content',
      );
      expect(screen.getByText('0098-A')).toBeInTheDocument();
    });

    // Export NhapKho keeping Mã VT and Lô date as Text
    await user.click(screen.getByRole('button', { name: /xuất excel nhập kho/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(2);
    });
    const [inboundSheet] = writeXlsxMock.mock.calls[1] as unknown as [unknown[][]];
    expect(inboundSheet[1]).toContainEqual({ type: String, value: 'BỘ 001' });
    expect(inboundSheet[1]).toContainEqual({ type: String, value: '0098-A' });

    // Switch to Outbound tab & type department filter (debounced -> 1 network request)
    await user.click(screen.getByRole('tab', { name: /lịch sử xuất kho/i }));
    await user.type(screen.getByLabelText('Lọc Khoa phòng'), 'Cấp Cứu');

    await waitFor(
      () => {
        expect(fetchSpy).toHaveBeenCalledWith(
          'https://api.example.test/api/v1/main-warehouse/B%E1%BB%98%20001/history?department=C%E1%BA%A5p+C%E1%BB%A9u',
          expect.anything(),
        );
      },
      { timeout: 1500 },
    );

    // Ensure intermediate keystrokes did not flood network
    const historyCalls = fetchSpy.mock.calls.filter(([url]) =>
      String(url).includes('/history'),
    );
    expect(historyCalls).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: /xuất excel xuất kho/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(3);
    });

    // Close drawer, clear main filters, open second item (0045) -> verifies zero stale department filter
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(screen.getByRole('button', { name: /đặt lại/i }));
    await user.click(
      screen.getByRole('button', { name: 'Găng tay phẫu thuật tiệt trùng' }),
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/main-warehouse/0045/history',
        expect.anything(),
      );
    });
  });

  it('renders PERMISSION_DENIED card and retries with ?refresh=true', async () => {
    const fetchSpy = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 'PERMISSION_DENIED',
            spreadsheetId: 'sheet-main-locked',
            screen: 'main-warehouse',
            message: 'Missing Viewer permission',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(mainOkFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderMainScreen();

    await waitFor(() => {
      expect(screen.getByText(/sheet-main-locked/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /kiểm tra lại quyền/i }));

    await waitFor(() => {
      expect(screen.getByText('Bộ đặt nội khí quản chuẩn')).toBeInTheDocument();
    });
  });
});
