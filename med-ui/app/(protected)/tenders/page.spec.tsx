import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TendersPage from '@/app/(protected)/tenders/page';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, setAuthSession } from '@/lib/auth/token-store';
import type { TendersResponse } from '@/services/types';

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
      extraOptionQty: 100,
      calledQty: 400,
      executedQty: 320,
      remainingQty: 1204,
      executedPercent: 21,
      exhaustionAlertQty: null,
      exhaustionAlertStatus: 'UNLINKED',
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
      exhaustionAlertQty: null,
      exhaustionAlertStatus: 'UNLINKED',
    },
  ],
  kpis: {
    totalPackages: 2,
    totalContractValueVnd: 2147141950,
    totalItems: 2,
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

  it('renders contracts, KPIs, items, combined filters, refresh, and 2-mode Excel export', async () => {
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

    // Verifies contracts & KPI formatting including leading-zero Tax ID
    expect(screen.getByText('2.147.141.950 đ')).toBeInTheDocument();
    expect(screen.getByText(/0500391288/)).toBeInTheDocument();
    expect(screen.getByText('1.524')).toBeInTheDocument();
    expect(screen.getAllByText(/chưa liên kết/i).length).toBeGreaterThanOrEqual(2);

    // Filter by Part + % threshold (>= 80) leaves only BK26-9
    await user.selectOptions(screen.getByLabelText('Lọc theo Phần'), 'BK26');
    await user.type(screen.getByLabelText('Giá trị phần trăm'), '80');

    await waitFor(() => {
      expect(screen.queryByText('Dây dẫn nội soi can thiệp')).not.toBeInTheDocument();
      expect(screen.getByText('Bơm tiêm vô khuẩn 5ml')).toBeInTheDocument();
    });

    // Mode 1: Full Excel export of filtered items (1 item: BK26-9 with 85% -> 0.85)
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
      { type: String, value: 'Chưa liên kết (UNLINKED)' },
    ]);

    // Mode 2: Slim catalog export (4 columns)
    await user.click(screen.getByRole('button', { name: /xuất rút gọn danh mục/i }));
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(2);
    });
    const [slimSheetData] = writeXlsxMock.mock.calls[1] as unknown as [unknown[][]];
    expect(slimSheetData[0]).toHaveLength(4);
    expect(slimSheetData[1]).toEqual([
      { type: Number, value: 1, format: '#,##0' },
      { type: String, value: 'BK26-9' },
      { type: String, value: '01 Hộp' },
      {
        type: String,
        value: 'Bơm tiêm vô khuẩn 5ml - CÔNG TY TNHH LÊ LỢI',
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
});
