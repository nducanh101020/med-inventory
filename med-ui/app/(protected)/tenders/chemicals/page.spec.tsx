import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ChemicalTendersPage from '@/app/(protected)/tenders/chemicals/page';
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

const hcxnOkFixture: Extract<TendersResponse, { status: 'OK' }> = {
  status: 'OK',
  contracts: [
    {
      stt: 1,
      tenderName: 'Mua sắm hóa chất xét nghiệm 2026',
      partTitle: 'Hóa chất xét nghiệm huyết học XN330',
      partCode: '',
      planDecision: '262/QĐ',
      plannedValueVnd: 1867687500,
      awardDecision: '361/QĐ',
      hospitalAwardDecision: '',
      negotiationRef: '15/05/2026',
      supplier: 'CÔNG TY TNHH THIẾT BỊ Y TẾ HAMEMY',
      taxId: '0103657372',
      contractNumber: 'HD-HAMEMY',
      signedDate: '2026-05-18',
      liquidatedDate: null,
      contractValueVnd: 1867687500,
      acceptedValueVnd: null,
      liquidatedValueVnd: null,
      remainingValueVnd: null,
      valueInWords: 'Một tỷ tám trăm...',
    },
    {
      stt: 2,
      tenderName: 'Mua sắm hóa chất xét nghiệm 2026',
      partTitle: 'Hóa chất xét nghiệm sinh hóa BA400',
      partCode: '',
      planDecision: '262/QĐ',
      plannedValueVnd: 1004877405,
      awardDecision: '361/QĐ',
      hospitalAwardDecision: '',
      negotiationRef: '15/05/2026',
      supplier: 'CÔNG TY TNHH THIẾT BỊ MINH TÂM',
      taxId: '0101268476',
      contractNumber: 'HD-MINHTAM',
      signedDate: '2026-05-18',
      liquidatedDate: null,
      contractValueVnd: 1004877405,
      acceptedValueVnd: null,
      liquidatedValueVnd: null,
      remainingValueVnd: null,
      valueInWords: 'Một tỷ...',
    },
  ],
  items: [
    {
      supplier: 'CÔNG TY TNHH THIẾT BỊ Y TẾ HAMEMY',
      partCode: 'XN26',
      code: 'XN26-1',
      contractNumber: '',
      unit: 'Thùng',
      requestingDepartments: '',
      description: 'Dung dịch pha loãng',
      tradeName: 'Cellpack DCL',
      unitPriceVnd: 3265500,
      awardedQty: 120,
      extraOptionQty: 0,
      calledQty: null,
      executedQty: 60,
      remainingQty: 60,
      executedPercent: 50,
    },
    {
      supplier: 'CÔNG TY TNHH THIẾT BỊ MINH TÂM',
      partCode: 'BA26',
      code: 'BA26-8',
      contractNumber: '',
      unit: 'Hộp',
      requestingDepartments: '',
      description: 'Chất kiểm chứng sinh hóa mức 1',
      tradeName: 'BIOCHEMISTRY CONTROL SERUM I',
      unitPriceVnd: 3057600,
      awardedQty: 5,
      extraOptionQty: 1,
      calledQty: null,
      executedQty: 5,
      remainingQty: 1,
      executedPercent: 100,
    },
  ],
  kpis: {
    totalPackages: 2,
    totalContractValueVnd: 2872564905,
    totalItems: 2,
    parts: ['BA26', 'XN26'],
    suppliers: [
      'CÔNG TY TNHH THIẾT BỊ MINH TÂM',
      'CÔNG TY TNHH THIẾT BỊ Y TẾ HAMEMY',
    ],
  },
  meta: {
    spreadsheetId: 'sheet-hcxn-id',
    cachedAt: '2026-12-12T01:40:00.000Z',
  },
};

function renderChemicalsPage() {
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <AuthProvider>
        <ChemicalTendersPage />
      </AuthProvider>
    </SWRConfig>,
  );
}

describe('/tenders/chemicals HCXN screen end-to-end behavior', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api/v1');
    vi.stubEnv(
      'NEXT_PUBLIC_GOOGLE_CLIENT_ID',
      'client-id.apps.googleusercontent.com',
    );
    setAuthSession('valid-token', 3600);
    writeXlsxMock.mockClear();
    toFileMock.mockClear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
    vi.unstubAllEnvs();
  });

  it('renders dedicated Tên thương mại column, filters by contract supplier card, and exports Excel with Tên thương mại + Lot / Date', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(hcxnOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderChemicalsPage();

    await waitFor(() => {
      expect(screen.getByText('Cellpack DCL')).toBeInTheDocument();
    });
    expect(screen.getAllByText(/QĐ 361\/QĐ/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/HĐ HD-HAMEMY/)).not.toBeInTheDocument();

    expect(
      screen.getByRole('columnheader', { name: /tên thương mại/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('BIOCHEMISTRY CONTROL SERUM I')).toBeInTheDocument();

    // Clicking contract card filters by supplier (since HCXN contract has no partCode)
    await user.click(screen.getByRole('button', { name: /gói #1/i }));
    await waitFor(() => {
      expect(
        screen.queryByText('BIOCHEMISTRY CONTROL SERUM I'),
      ).not.toBeInTheDocument();
      expect(screen.getByText('Cellpack DCL')).toBeInTheDocument();
    });

    // Select item, enter proposed qty clamped to 60, and export proposed Excel
    await user.click(screen.getByLabelText('Chọn XN26-1'));
    const qtyInput = screen.getByLabelText('Số lượng đề xuất XN26-1');
    await user.type(qtyInput, '90');
    expect(qtyInput).toHaveValue(60);

    await user.click(
      screen.getByRole('button', { name: /xuất đề xuất đã chọn/i }),
    );
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    });

    const [proposedSheet] = writeXlsxMock.mock.calls[0] as unknown as [
      Array<Array<{ value: unknown }>>,
    ];
    expect(proposedSheet[0]?.map((cell) => cell.value)).toEqual([
      'STT',
      'Mã',
      'Phần',
      'Danh mục và đơn vị cung cấp',
      'Tên thương mại',
      'Đơn vị tính',
      'Đơn giá',
      'Còn lại thầu',
      'Số lượng đề xuất',
      'Thành tiền đề xuất',
      'Lot / Date',
    ]);
    expect(proposedSheet[1]?.[4]?.value).toBe('Cellpack DCL');
    expect(proposedSheet[1]?.[5]?.value).toBe('Thùng');
    expect(proposedSheet[1]?.[10]?.value).toBe('');

    // Also verify Full Excel export contains Tên thương mại and Lot / Date
    await user.click(
      screen.getByRole('button', { name: /xuất excel \(đầy đủ\)/i }),
    );
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(2);
    });

    const [fullSheet] = writeXlsxMock.mock.calls[1] as unknown as [
      Array<Array<{ value: unknown }>>,
    ];
    expect(fullSheet[0]?.map((cell) => cell.value)).toEqual([
      'STT',
      'Mã',
      'Danh mục và đơn vị cung cấp',
      'Tên thương mại',
      'Đơn vị tính',
      'Số lượng trúng thầu',
      '% đã sử dụng',
      'Còn lại',
      'Lot / Date',
    ]);
    expect(fullSheet[1]?.[3]?.value).toBe('Cellpack DCL');
    expect(fullSheet[1]?.[4]?.value).toBe('Thùng');
    expect(fullSheet[1]?.[8]?.value).toBe('');

    // Rút gọn danh mục cũng đặt Đơn vị tính sau 2 cột tên
    await user.click(
      screen.getByRole('button', { name: /xuất rút gọn danh mục/i }),
    );
    await waitFor(() => {
      expect(writeXlsxMock).toHaveBeenCalledTimes(3);
    });

    const [slimSheet] = writeXlsxMock.mock.calls[2] as unknown as [
      Array<Array<{ value: unknown }>>,
    ];
    expect(slimSheet[0]?.map((cell) => cell.value)).toEqual([
      'STT',
      'Mã',
      'Danh mục và đơn vị cung cấp',
      'Tên thương mại',
      'Đơn vị tính',
    ]);
    expect(slimSheet[1]?.[3]?.value).toBe('Cellpack DCL');
    expect(slimSheet[1]?.[4]?.value).toBe('Thùng');
  });

  it('places Đơn vị tính right after the two name columns in the HCXN table', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(hcxnOkFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    renderChemicalsPage();

    await waitFor(() => {
      expect(screen.getByText('Cellpack DCL')).toBeInTheDocument();
    });
    expect(screen.getAllByText(/QĐ 361\/QĐ/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/HĐ HD-HAMEMY/)).not.toBeInTheDocument();

    const headers = screen
      .getAllByRole('columnheader')
      .map((header) => header.textContent?.trim().toLowerCase() ?? '');
    const indexOf = (label: string) =>
      headers.findIndex((header) => header.includes(label));

    expect(indexOf('danh mục & đơn vị cung cấp')).toBeGreaterThan(-1);
    expect(indexOf('tên thương mại')).toBeGreaterThan(
      indexOf('danh mục & đơn vị cung cấp'),
    );
    expect(indexOf('đơn vị tính')).toBeGreaterThan(indexOf('tên thương mại'));
    expect(indexOf('đơn giá')).toBeGreaterThan(indexOf('đơn vị tính'));
    expect(
      screen.queryByRole('columnheader', { name: 'Mua thêm' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('columnheader', { name: 'Gọi hàng' }),
    ).not.toBeInTheDocument();
  });

  it('renders clean NOT_CONFIGURED notice when HCXN tenders sheet is not configured', async () => {
    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          status: 'NOT_CONFIGURED',
          spreadsheetId: '',
          screen: 'chemical-tenders',
          message: 'Chưa cấu hình Google Sheet Hóa chất xét nghiệm (HCXN).',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderChemicalsPage();

    await waitFor(() => {
      expect(
        screen.getByText(/Chưa cấu hình nguồn dữ liệu Quản Lý Hóa Chất Xét Nghiệm/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText('Chưa cấu hình Google Sheet Hóa chất xét nghiệm (HCXN).'),
    ).toBeInTheDocument();
  });
});
