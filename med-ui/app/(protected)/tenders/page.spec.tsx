import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TendersPage from '@/app/(protected)/tenders/page';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, setAuthSession } from '@/lib/auth/token-store';
import type {
  MonthlyInvoicesResponse,
  TendersResponse,
} from '@/services/types';

const toFileMock = vi.fn().mockResolvedValue(undefined);
const writeXlsxMock = vi.fn(() => ({
  toFile: toFileMock,
  toBlob: vi.fn(),
}));

vi.mock('write-excel-file/browser', () => ({
  default: writeXlsxMock,
}));

const tendersOkFixture: Extract<TendersResponse, { status: 'OK' }> = {
  status: 'OK',
  contracts: [
    {
      stt: 1,
      tenderName: 'Gói thầu Vật tư tiêu hao 2026',
      partTitle: 'Vật tư nội soi',
      partCode: 'NS26',
      planDecision: 'QD-01',
      plannedValueVnd: 57460000,
      awardDecision: 'QD-02',
      hospitalAwardDecision: 'QD-03',
      negotiationRef: 'TT-01',
      supplier: 'CÔNG TY TNHH VIỆT ĐÔNG',
      taxId: '0500391288',
      contractNumber: 'HD-NS26',
      signedDate: '2026-05-22',
      liquidatedDate: null,
      contractValueVnd: 57460000,
      acceptedValueVnd: 12000000,
      liquidatedValueVnd: null,
      remainingValueVnd: 45460000,
      valueInWords: 'Năm mươi bảy triệu',
    },
    {
      stt: 2,
      tenderName: 'Gói thầu Vật tư tiêu hao 2026',
      partTitle: 'Bơm kim tiêm',
      partCode: 'BK26',
      planDecision: 'QD-01',
      plannedValueVnd: 2089681950,
      awardDecision: 'QD-02',
      hospitalAwardDecision: 'QD-03',
      negotiationRef: 'TT-02',
      supplier: 'CÔNG TY TNHH LÊ LỢI',
      taxId: '0106150742',
      contractNumber: 'HD-BK26',
      signedDate: '2026-05-22',
      liquidatedDate: null,
      contractValueVnd: 2089681950,
      acceptedValueVnd: 1800000000,
      liquidatedValueVnd: null,
      remainingValueVnd: 289681950,
      valueInWords: 'Hai tỷ',
    },
  ],
  items: [
    {
      supplier: 'CÔNG TY TNHH VIỆT ĐÔNG',
      partCode: 'NS26',
      code: '0042',
      contractNumber: 'HD-NS26',
      unit: 'Bộ',
      requestingDepartments: 'Nội soi',
      description: 'Dây dẫn nội soi can thiệp',
      unitPriceVnd: 150000,
      awardedQty: 1524,
      extraOptionQty: 250,
      calledQty: 400,
      executedQty: 320,
      remainingQty: 1204,
      executedPercent: 21,
    },
    {
      supplier: 'CÔNG TY TNHH LÊ LỢI',
      partCode: 'BK26',
      code: 'BK26-9',
      contractNumber: 'HD-BK26',
      unit: '01 Hộp',
      requestingDepartments: 'Cấp cứu',
      description: 'Bơm tiêm vô khuẩn 5ml',
      unitPriceVnd: 45000,
      awardedQty: 10000,
      extraOptionQty: 0,
      calledQty: 8500,
      executedQty: 8500,
      remainingQty: 1500,
      executedPercent: 85,
    },
    {
      supplier: 'CÔNG TY TNHH LÊ LỢI',
      partCode: 'BK26',
      code: 'BK26-ERR',
      contractNumber: 'HD-BK26',
      unit: 'Cái',
      requestingDepartments: 'Cấp cứu',
      description: 'Dây truyền dịch lỗi công thức',
      unitPriceVnd: 12000,
      awardedQty: null,
      extraOptionQty: null,
      calledQty: null,
      executedQty: null,
      remainingQty: null,
      executedPercent: null,
    },
  ],
  kpis: {
    totalPackages: 2,
    totalContractValueVnd: 2147141950,
    totalItems: 3,
    parts: ['BK26', 'NS26'],
    suppliers: ['CÔNG TY TNHH LÊ LỢI', 'CÔNG TY TNHH VIỆT ĐÔNG'],
  },
  meta: {
    spreadsheetId: 'sheet-tenders-id',
    cachedAt: '2026-12-05T08:00:00.000Z',
  },
};

function renderTendersScreen() {
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <AuthProvider>
        <TendersPage />
      </AuthProvider>
    </SWRConfig>,
  );
}

describe('/tenders Screen 4 end-to-end behavior', () => {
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

  it('renders contracts, KPIs, extraOptionQty + null warning, combined filters + search-aware Excel export, and refresh', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(tendersOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderTendersScreen();

    await waitFor(() => {
      expect(screen.getByText('Dây dẫn nội soi can thiệp')).toBeInTheDocument();
    });

    // Exhaustion alert column/filter are removed; contracts, extraOptionQty, and null-formula warning render
    expect(
      screen.queryByLabelText('Lọc theo Cảnh báo hết thầu'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Cảnh báo hết thầu/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Chưa liên kết \(UNLINKED\)/i),
    ).not.toBeInTheDocument();
    expect(screen.getByText('2.147.141.950 đ')).toBeInTheDocument();
    expect(screen.getByText(/0500391288/)).toBeInTheDocument();
    expect(screen.getAllByText(/QĐ QD-03/).length).toBeGreaterThan(0);
    expect(screen.queryByText('HĐ HD-NS26')).not.toBeInTheDocument();
    expect(
      screen.getAllByText('Gói thầu Vật tư tiêu hao 2026').length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('1.524')).toBeInTheDocument();
    expect(
      screen.queryByRole('columnheader', { name: 'Mua thêm' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('columnheader', { name: 'Gọi hàng' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/lỗi \/ thiếu số liệu/i)).toBeInTheDocument();

    // Filter by Part + exact % operator (= 85) leaves only BK26-9
    await user.selectOptions(screen.getByLabelText('Lọc theo Phần'), 'BK26');
    await user.selectOptions(screen.getByLabelText('Toán tử phần trăm'), '=');
    await user.type(screen.getByLabelText('Giá trị phần trăm'), '85');

    await waitFor(() => {
      expect(screen.queryByText('Dây dẫn nội soi can thiệp')).not.toBeInTheDocument();
      expect(screen.getByText('Bơm tiêm vô khuẩn 5ml')).toBeInTheDocument();
    });

    // Mode 1: Full Excel export of filtered items (BK26-9 with 85% -> 0.85)
    await user.click(screen.getByRole('button', { name: /xuất excel \(đầy đủ\)/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    });

    const [fullSheetData] = writeXlsxMock.mock.calls[0] as unknown as [unknown[][]];
    expect(fullSheetData).toHaveLength(2);
    expect(fullSheetData[1]).toEqual([
      { type: Number, value: 1, format: '#,##0' },
      { type: String, value: 'BK26-9' },
      { type: String, value: '01 Hộp' },
      {
        type: String,
        value: 'Bơm tiêm vô khuẩn 5ml - CÔNG TY TNHH LÊ LỢI',
      },
      { type: Number, value: 10000, format: '#,##0' },
      { type: Number, value: 0.85, format: '0.0%' },
      { type: Number, value: 1500, format: '#,##0' },
    ]);

    // Reset filters, search by accent-insensitive text ("day dan noi soi"), and export slim catalog
    await user.click(screen.getByRole('button', { name: /đặt lại/i }));
    await user.type(
      screen.getByRole('textbox', { name: /tìm theo mã/i }),
      'day dan noi soi',
    );
    await waitFor(() => {
      expect(screen.getByText('Hiển thị 1 kết quả')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /xuất rút gọn danh mục/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(2);
    });

    const [slimSheetData] = writeXlsxMock.mock.calls[1] as unknown as [unknown[][]];
    expect(slimSheetData).toHaveLength(2);
    expect(slimSheetData[1]).toEqual([
      { type: Number, value: 1, format: '#,##0' },
      { type: String, value: '0042' },
      { type: String, value: 'Bộ' },
      {
        type: String,
        value: 'Dây dẫn nội soi can thiệp - CÔNG TY TNHH VIỆT ĐÔNG',
      },
    ]);

    // Clicking "Làm mới dữ liệu" triggers ?refresh=true
    await user.click(screen.getByRole('button', { name: /làm mới dữ liệu/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/tenders?refresh=true',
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
            spreadsheetId: 'sheet-tenders-locked',
            screen: 'tenders',
            message: 'Missing Viewer permission',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(tendersOkFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            status: 'OK',
            months: [],
            totals: { vtAmountVnd: 0, hcAmountVnd: 0, totalAmountVnd: 0 },
            sources: {
              vt: { status: 'OK', spreadsheetId: 't-id', range: 'Hoa don - VT!A1:F' },
              hc: { status: 'OK', spreadsheetId: 'hc-id', range: 'Hoá đơn HC!A1:F' },
            },
            meta: { cachedAt: '2026-12-27T00:00:00.000Z' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderTendersScreen();

    await waitFor(() => {
      expect(screen.getByText(/sheet-tenders-locked/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /kiểm tra lại quyền/i }));

    await waitFor(() => {
      expect(screen.getByText('Dây dẫn nội soi can thiệp')).toBeInTheDocument();
    });
  });

  it('allows selecting items via checklist, clamping proposed quantities to remainingQty, and exporting selected items', async () => {
    globalThis.fetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(JSON.stringify(tendersOkFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    const user = userEvent.setup();
    renderTendersScreen();

    await waitFor(() => {
      expect(screen.getByText('Dây dẫn nội soi can thiệp')).toBeInTheDocument();
    });

    const exportSelectedBtn = screen.getByRole('button', {
      name: /xuất đề xuất đã chọn/i,
    });
    expect(exportSelectedBtn).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: 'Chọn 0042' }));
    await user.type(screen.getByLabelText('Số lượng đề xuất 0042'), '10');

    // BK26-9 has remainingQty = 1500; entering 9999 clamps to 1500 and auto-checks row
    const bkInput = screen.getByLabelText('Số lượng đề xuất BK26-9');
    await user.type(bkInput, '9999');

    await waitFor(() => {
      expect(bkInput).toHaveValue(1500);
      expect(screen.getByText(/tối đa 1\.500/i)).toBeInTheDocument();
      expect(
        screen.getByRole('checkbox', { name: 'Chọn BK26-9' }),
      ).toBeChecked();
      expect(
        screen.getByRole('button', { name: /xuất đề xuất đã chọn \(2\)/i }),
      ).toBeEnabled();
    });

    await user.click(
      screen.getByRole('button', { name: /xuất đề xuất đã chọn \(2\)/i }),
    );

    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    });

    const [proposedSheetData] = writeXlsxMock.mock.calls[0] as unknown as [
      unknown[][],
    ];
    expect(proposedSheetData).toHaveLength(3);
    expect(proposedSheetData[1]).toEqual([
      { type: Number, value: 1, format: '#,##0' },
      { type: String, value: '0042' },
      { type: String, value: 'NS26' },
      { type: String, value: 'Bộ' },
      {
        type: String,
        value: 'Dây dẫn nội soi can thiệp - CÔNG TY TNHH VIỆT ĐÔNG',
      },
      { type: Number, value: 150000, format: '#,##0' },
      { type: Number, value: 1204, format: '#,##0' },
      { type: Number, value: 10, format: '#,##0' },
      { type: Number, value: 1500000, format: '#,##0' },
    ]);
    expect(proposedSheetData[2]).toEqual([
      { type: Number, value: 2, format: '#,##0' },
      { type: String, value: 'BK26-9' },
      { type: String, value: 'BK26' },
      { type: String, value: '01 Hộp' },
      {
        type: String,
        value: 'Bơm tiêm vô khuẩn 5ml - CÔNG TY TNHH LÊ LỢI',
      },
      { type: Number, value: 45000, format: '#,##0' },
      { type: Number, value: 1500, format: '#,##0' },
      { type: Number, value: 1500, format: '#,##0' },
      { type: Number, value: 67500000, format: '#,##0' },
    ]);
  });

  it('renders clean NOT_CONFIGURED notice when VTTH tenders sheet is not configured', async () => {
    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          status: 'NOT_CONFIGURED',
          spreadsheetId: '',
          screen: 'tenders',
          message: 'Chưa cấu hình Google Sheet Thầu & Tiếp Liệu (VTTH).',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderTendersScreen();

    await waitFor(() => {
      expect(
        screen.getByText(/Chưa cấu hình nguồn dữ liệu Quản Lý Thầu & Tiếp Liệu/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText('Chưa cấu hình Google Sheet Thầu & Tiếp Liệu (VTTH).'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /mở cấu hình sheet/i }),
    ).toHaveAttribute('href', '/settings');
  });

  it('keeps progress distribution chart and renders monthly VT/HC invoice chart beside/below it, refreshing both on click', async () => {
    const monthlyInvoicesFixture: MonthlyInvoicesResponse = {
      status: 'OK',
      months: [
        {
          month: '2026-05',
          vtAmountVnd: 194015000,
          hcAmountVnd: 125700000,
          vtCount: 2,
          hcCount: 1,
          totalAmountVnd: 319715000,
        },
        {
          month: '2026-06',
          vtAmountVnd: 25284000,
          hcAmountVnd: 82200000,
          vtCount: 1,
          hcCount: 1,
          totalAmountVnd: 107484000,
        },
      ],
      totals: {
        vtAmountVnd: 219299000,
        hcAmountVnd: 207900000,
        totalAmountVnd: 427199000,
      },
      sources: {
        vt: { status: 'OK', spreadsheetId: 't-id', range: 'Hoa don - VT!A1:F' },
        hc: {
          status: 'PERMISSION_DENIED',
          spreadsheetId: 'hc-id',
          range: 'Hoá đơn HC!A1:F',
          message: 'Thiếu quyền xem Hoá đơn HC.',
        },
      },
      meta: { cachedAt: '2026-12-27T01:00:00.000Z' },
    };

    const fetchSpy = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/tenders/monthly-invoices')) {
        return new Response(JSON.stringify(monthlyInvoicesFixture), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(tendersOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderTendersScreen();

    await waitFor(() => {
      expect(
        screen.getByText(/Số tiền nhập Vật tư & Hóa chất theo tháng/i),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(/Phân bổ tiến độ thực hiện VTTH/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/219\.299\.000 đ/)).toBeInTheDocument();
    expect(screen.getByText(/207\.900\.000 đ/)).toBeInTheDocument();
    expect(screen.getByText(/Thiếu quyền xem Hoá đơn HC/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /làm mới dữ liệu/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.example.test/api/v1/tenders/monthly-invoices?refresh=true',
        expect.anything(),
      );
    });
  });

  it('confirms proposed order via dialog, upgrades write scope incrementally, calls POST /tenders/confirm-order and exports Excel with Mã phiếu', async () => {
    writeXlsxMock.mockClear();
    const grantedScopes = new Set<string>([
      'https://www.googleapis.com/auth/spreadsheets.readonly',
      'openid',
      'email',
      'profile',
    ]);
    Object.assign(window, {
      google: {
        accounts: {
          oauth2: {
            initTokenClient: vi.fn((config: {
              scope: string;
              callback: (res: { access_token: string; expires_in: number }) => void;
            }) => ({
              requestAccessToken: () => {
                for (const s of config.scope.split(/\s+/)) {
                  grantedScopes.add(s);
                }
                config.callback({
                  access_token: 'write-upgraded-token',
                  expires_in: 3600,
                });
              },
            })),
            hasGrantedAllScopes: vi.fn(
              (_res: unknown, first: string, ...rest: string[]) =>
                [first, ...rest].every((s) => grantedScopes.has(s)),
            ),
          },
        },
      },
    });

    const fetchSpy = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      if (url.includes('/settings/sheets')) {
        return new Response(
          JSON.stringify({
            source: 'kv',
            updatedAt: null,
            summaryDate: '2026-12-27',
            sheets: {
              retailWarehouse: { spreadsheetId: '', url: '', summaryRange: '', historyRange: '' },
              mainWarehouse: { spreadsheetId: '', url: '', summaryRange: '', inboundRange: '', outboundRange: '' },
              tenders: { spreadsheetId: 't-id', url: '', contractsRange: '', itemsRange: '' },
              orderConfirmation: {
                spreadsheetId: 'confirm-sheet-id',
                url: 'https://docs.google.com/spreadsheets/d/confirm-sheet-id/edit',
                range: 'XacNhanGoiHang!A1:N',
              },
            },
            constants: {
              lowStockThreshold: 10,
              criticalExpiryDays: 90,
              warningExpiryDays: 180,
              cacheTtlMs: 90000,
              defaultDepartments: [],
              noteBadges: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/tenders/confirm-order') && init?.method === 'POST') {
        const parsed = JSON.parse(String(init.body));
        return new Response(
          JSON.stringify({
            status: 'OK',
            orderCode: parsed.orderCode,
            appendedRows: parsed.items.length,
            confirmedAt: '2026-12-27T02:00:00.000Z',
            alreadyConfirmed: false,
            spreadsheetId: 'confirm-sheet-id',
            range: 'XacNhanGoiHang!A1:N',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify(tendersOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderTendersScreen();

    await waitFor(() => {
      expect(screen.getByText('Dây dẫn nội soi can thiệp')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText('Số lượng đề xuất 0042'), '12');

    const confirmTrigger = screen.getByRole('button', {
      name: /xác nhận gọi hàng \(1\)/i,
    });
    await user.click(confirmTrigger);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /ghi sheet & xuất excel/i }),
      ).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/ghi chú/i), 'Giao gấp thứ 2');
    await user.click(
      screen.getByRole('button', { name: /ghi sheet & xuất excel/i }),
    );

    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    });

    const postCall = fetchSpy.mock.calls.find(
      ([u, init]) => String(u).includes('/tenders/confirm-order') && init?.method === 'POST',
    );
    expect(postCall).toBeDefined();
    const sentBody = JSON.parse(String(postCall?.[1]?.body));
    expect(sentBody.category).toBe('VTTH');
    expect(sentBody.note).toBe('Giao gấp thứ 2');
    expect(sentBody.items[0]).toMatchObject({ code: '0042', proposedQty: 12 });

    const [workbookData] = writeXlsxMock.mock.calls[0] as unknown as [
      Array<Array<{ value: unknown }>>,
    ];
    expect(workbookData[0][0]?.value).toBe('Mã phiếu');
    expect(workbookData[1][0]?.value).toBe(sentBody.orderCode);
  });

  it('shows link to /settings in ConfirmOrderDialog when backend returns CONFIRMATION_SHEET_NOT_CONFIGURED', async () => {
    writeXlsxMock.mockClear();
    setAuthSession('valid-token', 3600, { hasWriteScope: true });

    globalThis.fetch = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      if (url.includes('/settings/sheets')) {
        return new Response(
          JSON.stringify({
            source: 'kv',
            updatedAt: null,
            summaryDate: '2026-12-27',
            sheets: {
              retailWarehouse: { spreadsheetId: '', url: '', summaryRange: '', historyRange: '' },
              mainWarehouse: { spreadsheetId: '', url: '', summaryRange: '', inboundRange: '', outboundRange: '' },
              tenders: { spreadsheetId: 't-id', url: '', contractsRange: '', itemsRange: '' },
              orderConfirmation: { spreadsheetId: '', url: '', range: 'XacNhanGoiHang!A1:N' },
            },
            constants: {
              lowStockThreshold: 10,
              criticalExpiryDays: 90,
              warningExpiryDays: 180,
              cacheTtlMs: 90000,
              defaultDepartments: [],
              noteBadges: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/tenders/confirm-order') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            code: 'CONFIRMATION_SHEET_NOT_CONFIGURED',
            message: 'Chưa cấu hình Google Sheet xác nhận gọi hàng trong Cài đặt.',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify(tendersOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const user = userEvent.setup();
    renderTendersScreen();

    await waitFor(() => {
      expect(screen.getByText('Dây dẫn nội soi can thiệp')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText('Số lượng đề xuất 0042'), '5');
    await user.click(
      screen.getByRole('button', { name: /xác nhận gọi hàng \(1\)/i }),
    );
    await user.click(
      await screen.findByRole('button', { name: /ghi sheet & xuất excel/i }),
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Chưa cấu hình Google Sheet xác nhận gọi hàng/i,
      );
    });
    expect(screen.getByRole('link', { name: /cài đặt/i })).toHaveAttribute(
      'href',
      '/settings',
    );
    expect(writeXlsxMock).not.toHaveBeenCalled();
  });
});
