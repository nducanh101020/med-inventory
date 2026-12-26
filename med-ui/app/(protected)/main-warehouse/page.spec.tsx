import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MainWarehousePage from '@/app/(protected)/main-warehouse/page';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, setAuthSession } from '@/lib/auth/token-store';
import type {
  MainDepartmentUsageResponse,
  MainHistoryResponse,
  MainMonthlyDepartmentReportResponse,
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
      category: 'Vật tư',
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
      category: 'Hóa chất',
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
    {
      maVt: 'VT-777',
      tenDungChung: 'Bộ dụng cụ y tế dự phòng cấp cứu',
      tenThuongMai: 'Emergency Kit D',
      specification: 'Size S',
      unit: 'Cái',
      // Mã không có trong danh mục DM_VatTu -> API trả chuỗi rỗng
      category: '',
      openingQty: 30,
      inboundQty: 4,
      outboundQty: 22,
      closingQty: 12,
      closingValueVnd: 120000,
      contractNumber: 'HD-MAIN-03',
      nearestInboundExpiry: null,
      daysUntilExpiry: null,
      expiryAlertStatus: 'OK',
      stockStatus: 'OK',
    },
  ],
  kpis: {
    totalItems: 3,
    totalClosingValueVnd: 870000,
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

const deptUsageOkFixture: Extract<MainDepartmentUsageResponse, { status: 'OK' }> =
  {
    status: 'OK',
    items: [
      {
        department: 'Khoa Xét nghiệm',
        supplyValueVnd: 43208000,
        instrumentValueVnd: 0,
        chemicalValueVnd: 588415739,
        totalValueVnd: 631623739,
      },
      {
        department: 'Khoa Gây mê hồi sức',
        supplyValueVnd: 16493750,
        instrumentValueVnd: 25310000,
        chemicalValueVnd: 3200000,
        totalValueVnd: 45003750,
      },
    ],
    totals: {
      supplyValueVnd: 59701750,
      instrumentValueVnd: 25310000,
      chemicalValueVnd: 591615739,
      totalValueVnd: 676627489,
    },
    meta: {
      spreadsheetId: 'sheet-retail-id',
      range: 'BC_SU_DUNG_CAC_KHOA_KHO_CHINH!AA1:AF',
      cachedAt: '2026-12-26T08:00:00.000Z',
    },
  };

const monthlyReportOkFixture: Extract<
  MainMonthlyDepartmentReportResponse,
  { status: 'OK' }
> = {
  status: 'OK',
  availableMonths: ['2026-12', '2026-11'],
  selectedMonth: '2026-11',
  summaryRows: [
    {
      department: 'Khoa Ngoại',
      distinctItemCount: 2,
      dispatchCount: 3,
      totalQty: 15,
      totalValueVnd: 1500000,
      sharePercent: 60,
    },
    {
      department: 'Khoa Nội',
      distinctItemCount: 1,
      dispatchCount: 1,
      totalQty: 10,
      totalValueVnd: 1000000,
      sharePercent: 40,
    },
  ],
  detailRows: [
    {
      department: 'Khoa Ngoại',
      maVt: 'BỘ 001',
      itemName: 'Bộ đặt nội khí quản chuẩn',
      unit: 'Bộ',
      category: 'Vật tư',
      totalQty: 15,
      totalValueVnd: 1500000,
    },
  ],
  meta: {
    spreadsheetId: 'sheet-main-id',
    cachedAt: '2026-12-26T08:00:00.000Z',
  },
};

function renderMainScreen() {
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <AuthProvider>
        <MainWarehousePage />
      </AuthProvider>
    </SWRConfig>,
  );
}

/** Các dòng dữ liệu của bảng (bỏ dòng tiêu đề). */
function getBodyRows(): HTMLElement[] {
  return screen.getAllByRole('row').slice(1);
}

function getRowByMaVt(maVt: string): HTMLElement {
  const row = getBodyRows().find(
    (candidate) => within(candidate).queryByText(maVt) !== null,
  );
  if (!row) {
    throw new Error(`Không tìm thấy dòng có Mã VT "${maVt}"`);
  }
  return row;
}

function getColumnHeaders(): string[] {
  return screen
    .getAllByRole('columnheader')
    .map((cell) => cell.textContent?.trim() ?? '');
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

  it('shows the "Loại vật tư" column right after ĐVT, filters/searches by material type, and exports it', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(mainOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderMainScreen();

    await waitFor(() => {
      expect(screen.getByText('Bộ đặt nội khí quản chuẩn')).toBeInTheDocument();
    });

    // Placeholder của ô tìm kiếm phải nêu Loại vật tư (tìm kiếm đã khớp cột này)
    expect(
      screen.getByRole('textbox', { name: /tìm theo mã vt/i }),
    ).toHaveAttribute('placeholder', expect.stringContaining('Loại vật tư'));

    // Cột "Loại vật tư" nằm NGAY SAU cột ĐVT (khối mô tả vật tư trước khối số liệu)
    const headerLabels = getColumnHeaders();
    const unitColumnIndex = headerLabels.indexOf('ĐVT');
    expect(unitColumnIndex).toBeGreaterThanOrEqual(0);
    expect(headerLabels[unitColumnIndex + 1]).toBe('Loại vật tư');

    // Mã có trong danh mục hiện loại vật tư; mã không có hiện "-" dạng chữ thường
    const cataloguedRow = getRowByMaVt('BỘ 001');
    expect(within(cataloguedRow).getByText('Vật tư')).toBeInTheDocument();
    const uncataloguedRow = getRowByMaVt('VT-777');
    expect(within(uncataloguedRow).getByText('-')).toBeInTheDocument();

    // Bộ lọc chỉ liệt kê loại vật tư thực sự có trong dữ liệu đang tải
    const categoryFilter = screen.getByLabelText(
      'Lọc theo Loại vật tư',
    ) as HTMLSelectElement;
    expect(Array.from(categoryFilter.options).map((opt) => opt.value)).toEqual([
      'ALL',
      'Hóa chất',
      'Vật tư',
    ]);

    // Lọc theo loại vật tư thu hẹp đúng tập dòng
    await user.selectOptions(categoryFilter, 'Vật tư');
    await waitFor(() => {
      expect(screen.getByText('Bộ đặt nội khí quản chuẩn')).toBeInTheDocument();
      expect(
        screen.queryByText('Găng tay phẫu thuật tiệt trùng'),
      ).not.toBeInTheDocument();
      expect(screen.queryByText('VT-777')).not.toBeInTheDocument();
    });

    // Bộ lọc loại vật tư KẾT HỢP (AND) với bộ lọc trạng thái tồn kho
    await user.selectOptions(
      screen.getByLabelText('Lọc theo Trạng thái Tồn kho'),
      'OUT_OF_STOCK',
    );
    await waitFor(() => {
      expect(
        screen.getByText('Không có dữ liệu phù hợp với bộ lọc.'),
      ).toBeInTheDocument();
    });

    // Nút "Đặt lại" xoá được cả bộ lọc loại vật tư
    await user.click(screen.getByRole('button', { name: /đặt lại/i }));
    await waitFor(() => {
      expect(
        (screen.getByLabelText('Lọc theo Loại vật tư') as HTMLSelectElement)
          .value,
      ).toBe('ALL');
      expect(screen.getByText('Bộ đặt nội khí quản chuẩn')).toBeInTheDocument();
      expect(screen.getByText('Găng tay phẫu thuật tiệt trùng')).toBeInTheDocument();
      expect(screen.getByText('VT-777')).toBeInTheDocument();
    });

    // Tìm kiếm nhanh khớp theo tên loại vật tư (không phân biệt dấu/hoa thường)
    await user.type(
      screen.getByRole('textbox', { name: /tìm theo mã vt/i }),
      'hoa chat',
    );
    await waitFor(() => {
      expect(screen.getByText('Găng tay phẫu thuật tiệt trùng')).toBeInTheDocument();
      expect(
        screen.queryByText('Bộ đặt nội khí quản chuẩn'),
      ).not.toBeInTheDocument();
    });

    // Xuất Excel: cột "Loại vật tư" nằm ngay sau ĐVT và mang đúng giá trị đang hiển thị
    await user.click(screen.getByRole('button', { name: /đặt lại/i }));
    await user.selectOptions(
      screen.getByLabelText('Lọc theo Loại vật tư'),
      'Vật tư',
    );
    await waitFor(() => {
      expect(screen.getByText('Hiển thị 1 kết quả')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /xuất excel kho chính/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    });
    const [filteredSheetData] = writeXlsxMock.mock.calls[0] as unknown as [
      unknown[][],
    ];
    const filteredHeaderRow = filteredSheetData[0] as { value: string }[];
    expect(filteredHeaderRow[5].value).toBe('ĐVT');
    expect(filteredHeaderRow[6].value).toBe('Loại vật tư');
    const filteredFirstRow = filteredSheetData[1] as { value: string }[];
    expect(filteredFirstRow[5]).toEqual({ type: String, value: 'Bộ' });
    expect(filteredFirstRow[6]).toEqual({ type: String, value: 'Vật tư' });

    // Mã không có trong danh mục xuất ra đúng giá trị đang hiển thị trên màn hình
    await user.click(screen.getByRole('button', { name: /đặt lại/i }));
    await user.click(screen.getByRole('button', { name: /xuất excel kho chính/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(2);
    });
    const [allSheetData] = writeXlsxMock.mock.calls[1] as unknown as [
      unknown[][],
    ];
    const uncataloguedExportRow = allSheetData
      .slice(1)
      .find(
        (row) => (row as { value: string }[])[1]?.value === 'VT-777',
      ) as { value: string }[];
    expect(uncataloguedExportRow[6]).toEqual({ type: String, value: '-' });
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
      )
      .mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes('/main-warehouse/department-usage')) {
          return new Response(JSON.stringify(deptUsageOkFixture), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify(monthlyReportOkFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      });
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

  it('renders clean NOT_CONFIGURED notice when main warehouse sheet is not configured', async () => {
    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          status: 'NOT_CONFIGURED',
          spreadsheetId: '',
          screen: 'main-warehouse',
          message: 'Chưa cấu hình Google Sheet Kho Chính.',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderMainScreen();

    await waitFor(() => {
      expect(
        screen.getByText(/Chưa cấu hình nguồn dữ liệu Quản Lý Kho Chính/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText('Chưa cấu hình Google Sheet Kho Chính.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /mở cấu hình sheet/i }),
    ).toHaveAttribute('href', '/settings');
  });

  it('replaces expiry chart with BC_SU_DUNG_CAC_KHOA_KHO_CHINH department usage chart and exports 2-sheet monthly department report', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/main-warehouse/department-usage')) {
        return new Response(JSON.stringify(deptUsageOkFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/main-warehouse/monthly-department-report')) {
        return new Response(JSON.stringify(monthlyReportOkFixture), {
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
      expect(
        screen.getByText(/Tình hình sử dụng các khoa\/phòng/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.queryByText(/Phân bổ cảnh báo hạn dùng/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/676\.627\.489 đ/)).toBeInTheDocument();

    const monthSelect = screen.getByLabelText('Chọn tháng báo cáo khoa phòng');
    await user.selectOptions(monthSelect, '2026-11');

    await user.click(
      screen.getByRole('button', { name: /xuất báo cáo tháng/i }),
    );

    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    });

    const [workbookSheets] = writeXlsxMock.mock.calls[0] as unknown as [
      Array<{ sheet: string; data: unknown[][] }>,
    ];
    expect(workbookSheets).toHaveLength(2);
    expect(workbookSheets[0]?.sheet).toBe('TongHop_KhoaPhong');
    expect(workbookSheets[0]?.data[1]?.[1]).toEqual({
      type: String,
      value: 'Khoa Ngoại',
    });
    expect(workbookSheets[1]?.sheet).toBe('ChiTiet_MaVT');
    expect(workbookSheets[1]?.data[1]?.[2]).toEqual({
      type: String,
      value: 'BỘ 001',
    });
  });

  it('keeps main warehouse table usable when BC_SU_DUNG_CAC_KHOA_KHO_CHINH returns PERMISSION_DENIED', async () => {
    globalThis.fetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/main-warehouse/department-usage')) {
        return new Response(
          JSON.stringify({
            status: 'PERMISSION_DENIED',
            spreadsheetId: 'sheet-retail-locked',
            screen: 'main-warehouse',
            message: 'Thiếu quyền truy cập BC_SU_DUNG_CAC_KHOA_KHO_CHINH.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/main-warehouse/monthly-department-report')) {
        return new Response(JSON.stringify(monthlyReportOkFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(mainOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    renderMainScreen();

    await waitFor(() => {
      expect(screen.getByText('Bộ đặt nội khí quản chuẩn')).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Thiếu quyền truy cập BC_SU_DUNG_CAC_KHOA_KHO_CHINH/i),
    ).toBeInTheDocument();
  });
});
