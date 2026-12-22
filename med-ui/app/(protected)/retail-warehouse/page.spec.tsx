import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RetailWarehousePage from '@/app/(protected)/retail-warehouse/page';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, setAuthSession } from '@/lib/auth/token-store';
import type {
  RetailHistoryResponse,
  RetailWarehouseResponse,
} from '@/services/types';

const toFileMock = vi.fn().mockResolvedValue(undefined);
const writeXlsxMock = vi.fn(() => ({
  toFile: toFileMock,
  toBlob: vi.fn(),
}));

vi.mock('write-excel-file/browser', () => ({
  default: writeXlsxMock,
}));

const retailOkFixture: Extract<RetailWarehouseResponse, { status: 'OK' }> = {
  status: 'OK',
  items: [
    {
      rowKey: 'DMC 013#6',
      idVt: 'DMC 013',
      name: 'Bơm tiêm 5ml loại A',
      category: 'Vật tư',
      unit: '01 Cái',
      unitPriceVnd: 1500,
      openingQty: 100,
      inboundQty: 500,
      departments: {
        'Khoa Nội': 200,
        'Khoa Ngũ Quan': 150,
      },
      totalReturnedQty: 0,
      retailUsedQty: 350,
      sheetUsageValueVnd: 525000,
      totalAmountVnd: 525000,
      closingQty: 250,
      closingValueVnd: 375000,
      baselineQty: 100,
      stt: 1,
    },
    {
      rowKey: 'DMC 013#7',
      idVt: 'DMC 013',
      name: 'Bơm tiêm 5ml loại B',
      category: 'Chưa phân loại',
      unit: 'Hộp',
      unitPriceVnd: 20000,
      openingQty: 10,
      inboundQty: 0,
      departments: {
        'Khoa Nội': 0,
        'Khoa Ngũ Quan': 0,
      },
      totalReturnedQty: 0,
      retailUsedQty: 0,
      sheetUsageValueVnd: 0,
      totalAmountVnd: 0,
      closingQty: 10,
      closingValueVnd: 200000,
      baselineQty: 10,
      stt: 2,
    },
  ],
  kpis: {
    totalItems: 2,
    totalUsageQty: 350,
    totalUsageValueVnd: 525000,
    totalClosingValueVnd: 575000,
    categories: ['Chưa phân loại', 'Vật tư'],
    departments: ['Khoa Nội', 'Khoa Ngũ Quan'],
    summaryRow: {
      totalUsageQty: 350,
      totalUsageValueVnd: 525000,
      totalClosingValueVnd: 575000,
    },
  },
  meta: {
    spreadsheetId: 'sheet-retail-id',
    cachedAt: '2026-12-05T08:00:00.000Z',
  },
};

const retailHistoryFixture: Extract<RetailHistoryResponse, { status: 'OK' }> = {
  status: 'OK',
  idVt: 'DMC 013',
  item: {
    ...retailOkFixture.items[0],
    idVt: 'DMC 013',
  },
  transactions: [
    {
      stt: 1,
      date: '2026-11-25',
      rawDate: '25/11/2026',
      voucherNo: 'PKL-01',
      idVt: 'DMC 013',
      itemName: 'Bơm tiêm 5ml loại A',
      category: 'Vật tư',
      department: 'Khoa Ngũ Quan',
      issuedQty: 15,
      unreturnedQty: 3,
      unitPriceVnd: 1500,
      usageValueVnd: 22500,
      enteredBy: 'Dược sĩ A',
      note: 'Tủ trực RHM và TMH phòng khám Ngũ Quan',
      noteBadges: ['RHM', 'TMH', 'Tủ trực'],
      maDmc: '00912',
      tenDanhMucDungChung: 'Bơm tiêm chuẩn',
    },
  ],
  departmentBreakdown: [
    { department: 'Khoa Nội', quantity: 200, sharePercent: 57.1 },
    { department: 'Khoa Ngũ Quan', quantity: 150, sharePercent: 42.9 },
    { department: 'Khoa Nhi', quantity: 0, sharePercent: 0 },
  ],
  totals: {
    transactionCount: 1,
    totalIssuedQty: 15,
    totalUnreturnedQty: 3,
    totalUsageValueVnd: 22500,
  },
  meta: {
    spreadsheetId: 'sheet-retail-id',
    cachedAt: '2026-12-05T08:00:00.000Z',
  },
};

function renderRetailScreen() {
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <AuthProvider>
        <RetailWarehousePage />
      </AuthProvider>
    </SWRConfig>,
  );
}

describe('/retail-warehouse Screen 2 end-to-end behavior', () => {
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

  it('preserves duplicate ID VT via rowKey, filters by date/category/dept/zero-usage, opens drawer with Ngũ Quan badges, and exports 3 Excel modes', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/history')) {
        return new Response(JSON.stringify(retailHistoryFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(retailOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderRetailScreen();

    // Both duplicate ID VT variants render independently
    await waitFor(() => {
      expect(screen.getByText('Bơm tiêm 5ml loại A')).toBeInTheDocument();
      expect(screen.getByText('Bơm tiêm 5ml loại B')).toBeInTheDocument();
    });

    // Search without accents hides A when query targets B, then resets cleanly
    const searchInput = screen.getByPlaceholderText(
      /tìm theo id vt, tên vật tư, loại/i,
    );
    await user.type(searchInput, 'loai b');
    await waitFor(() => {
      expect(screen.queryByText('Bơm tiêm 5ml loại A')).not.toBeInTheDocument();
      expect(screen.getByText('Bơm tiêm 5ml loại B')).toBeInTheDocument();
    });
    await user.clear(searchInput);

    // Date range inputs (Từ ngày / Đến ngày) are hidden from UI
    expect(screen.queryByLabelText('Từ ngày')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Đến ngày')).not.toBeInTheDocument();

    // Zero-usage toggle + category + department > 0 filters combine
    await user.click(
      screen.getByRole('checkbox', { name: /ẩn mục chưa phát sinh/i }),
    );
    await waitFor(() => {
      expect(screen.queryByText('Bơm tiêm 5ml loại B')).not.toBeInTheDocument();
    });

    await user.selectOptions(
      screen.getByRole('combobox', { name: /lọc theo loại vật tư/i }),
      'Chưa phân loại',
    );
    await waitFor(() => {
      expect(screen.queryByText('Bơm tiêm 5ml loại A')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /đặt lại/i }));
    await waitFor(() => {
      expect(screen.getByText('Bơm tiêm 5ml loại A')).toBeInTheDocument();
      expect(screen.getByText('Bơm tiêm 5ml loại B')).toBeInTheDocument();
    });

    await user.selectOptions(
      screen.getByRole('combobox', { name: /lọc theo khoa phòng/i }),
      'Khoa Ngũ Quan',
    );
    await waitFor(() => {
      expect(screen.queryByText('Bơm tiêm 5ml loại B')).not.toBeInTheDocument();
      expect(screen.getByText('Bơm tiêm 5ml loại A')).toBeInTheDocument();
    });

    // Force refresh sends ?refresh=true along with active query params (none after reset)
    await user.click(screen.getByRole('button', { name: /làm mới dữ liệu/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/retail-warehouse?refresh=true',
        expect.anything(),
      );
    });

    // Mode 1: Compact export preserves ID VT as Text
    await user.click(screen.getByRole('button', { name: /xuất bảng gọn/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    });
    const [compactData] = writeXlsxMock.mock.calls[0] as unknown as [unknown[][]];
    expect(compactData).toHaveLength(2);
    expect(compactData[1][1]).toEqual({ type: String, value: 'DMC 013' });

    // Mode 2: Full matrix export includes departments and TỔNG CỘNG TOÀN VIỆN footer row
    await user.click(screen.getByRole('button', { name: /xuất ma trận đầy đủ/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(2);
    });
    const [matrixData] = writeXlsxMock.mock.calls[1] as unknown as [unknown[][]];
    expect(matrixData).toHaveLength(3);
    expect(matrixData[2][2]).toEqual({
      type: String,
      value: 'TỔNG CỘNG TOÀN VIỆN',
    });
    expect(matrixData[2]).toContainEqual({
      type: Number,
      format: '#,##0',
      value: 200,
    });
    expect(matrixData[2]).toContainEqual({
      type: Number,
      format: '#,##0',
      value: 150,
    });

    // Open drill-down drawer -> verifies encoded :idVt/history, untruncated note + multi-badges + >0 dept toggle + history export
    await user.click(screen.getByRole('button', { name: 'Bơm tiêm 5ml loại A' }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/retail-warehouse/DMC%20013/history',
        expect.anything(),
      );
      expect(screen.getByRole('dialog')).toHaveAttribute(
        'data-slot',
        'dialog-content',
      );
      expect(
        screen.getByText('Tủ trực RHM và TMH phòng khám Ngũ Quan'),
      ).toBeInTheDocument();
    });

    const noteCell = screen
      .getByText('Tủ trực RHM và TMH phòng khám Ngũ Quan')
      .closest('td');
    expect(noteCell).not.toBeNull();
    expect(within(noteCell!).getByText('RHM')).toBeInTheDocument();
    expect(within(noteCell!).getByText('TMH')).toBeInTheDocument();
    expect(within(noteCell!).getByText('Tủ trực')).toBeInTheDocument();

    // Filter transactions by note badge keeps totals aligned with visible rows
    await user.selectOptions(
      screen.getByRole('combobox', { name: /lọc nhãn ghi chú/i }),
      'Da liễu',
    );
    await waitFor(() => {
      expect(screen.getByText('Không có giao dịch phù hợp.')).toBeInTheDocument();
      expect(screen.getByText(/0 lượt · SL xuất: 0/i)).toBeInTheDocument();
    });
    await user.selectOptions(
      screen.getByRole('combobox', { name: /lọc nhãn ghi chú/i }),
      'RHM',
    );
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toHaveAttribute(
        'data-slot',
        'dialog-content',
      );
      expect(
        screen.getByText('Tủ trực RHM và TMH phòng khám Ngũ Quan'),
      ).toBeInTheDocument();
      expect(screen.getByText(/1 lượt · SL xuất: 15/i)).toBeInTheDocument();
    });

    // Drawer department filter forwards query param to history API
    await user.selectOptions(
      screen.getByRole('combobox', { name: /lọc khoa phòng lịch sử/i }),
      'Khoa Ngũ Quan',
    );
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/retail-warehouse/DMC%20013/history?department=Khoa+Ng%C5%A9+Quan',
        expect.anything(),
      );
    });

    // Filter allocation table to > 0 hides Khoa Nhi (quantity: 0)
    expect(screen.getByText('Khoa Nhi')).toBeInTheDocument();
    await user.click(
      screen.getByRole('checkbox', { name: /chỉ hiện khoa có phát sinh/i }),
    );
    await waitFor(() => {
      expect(screen.queryByText('Khoa Nhi')).not.toBeInTheDocument();
    });

    // Mode 3: Drawer history export keeps ID VT & Ma_DMC as Text
    await user.click(screen.getByRole('button', { name: /xuất lịch sử chi tiết/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(3);
    });
    const [historySheet] = writeXlsxMock.mock.calls[2] as unknown as [unknown[][]];
    expect(historySheet[1]).toContainEqual({ type: String, value: '00912' });

    // Closing & reopening resets drawer filters via key={selectedItem.rowKey}
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByText('Khoa Nhi')).not.toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Bơm tiêm 5ml loại A' }));
    await waitFor(() => {
      expect(screen.getByText('Khoa Nhi')).toBeInTheDocument();
      expect(
        screen.getByRole('combobox', { name: /lọc nhãn ghi chú/i }),
      ).toHaveValue('ALL');
    });
  });

  it('recovers from API error and renders PERMISSION_DENIED retry with ?refresh=true', async () => {
    const fetchSpy = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 'PERMISSION_DENIED',
            spreadsheetId: 'sheet-retail-locked',
            screen: 'retail-warehouse',
            message: 'Missing Viewer permission',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(retailOkFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderRetailScreen();

    await waitFor(() => {
      expect(
        screen.getByText('Không thể tải dữ liệu Kho Lẻ'),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /thử lại/i }));
    await waitFor(() => {
      expect(screen.getByText(/sheet-retail-locked/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /kiểm tra lại quyền/i }));

    await waitFor(() => {
      expect(screen.getByText('Bơm tiêm 5ml loại A')).toBeInTheDocument();
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/retail-warehouse?refresh=true',
        expect.anything(),
      );
    });
  });

  it('renders clean NOT_CONFIGURED notice when retail warehouse sheet is not configured', async () => {
    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          status: 'NOT_CONFIGURED',
          spreadsheetId: '',
          screen: 'retail-warehouse',
          message: 'Chưa cấu hình Google Sheet Kho Lẻ.',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderRetailScreen();

    await waitFor(() => {
      expect(
        screen.getByText(/Chưa cấu hình nguồn dữ liệu Quản Lý Kho Lẻ/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Chưa cấu hình Google Sheet Kho Lẻ.')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /mở cấu hình sheet/i }),
    ).toHaveAttribute('href', '/settings');
  });
});
