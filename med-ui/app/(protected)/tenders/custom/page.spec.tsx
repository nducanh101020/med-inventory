import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CustomTenderPage from '@/app/(protected)/tenders/custom/page';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, setAuthSession } from '@/lib/auth/token-store';
import type { TendersResponse } from '@/services/types';

let currentSearch = 'source=goi-tim-mach-2027';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

const toFileMock = vi.fn().mockResolvedValue(undefined);
const writeXlsxMock = vi.fn(() => ({
  toFile: toFileMock,
  toBlob: vi.fn(),
}));

vi.mock('write-excel-file/browser', () => ({
  default: writeXlsxMock,
}));

const customVtthWithTradeNameFixture: Extract<TendersResponse, { status: 'OK' }> =
  {
    status: 'OK',
    source: {
      id: 'goi-tim-mach-2027',
      name: 'Gói Tim mạch 2027',
      formatPreset: 'vtth',
    },
    contracts: [
      {
        stt: 1,
        tenderName: 'Gói VTTH Tim mạch 2027',
        partTitle: 'Vật tư can thiệp mạch vành',
        partCode: 'TM27',
        planDecision: '10/QĐ',
        plannedValueVnd: 500000000,
        awardDecision: '20/QĐ',
        hospitalAwardDecision: '21/QĐ',
        negotiationRef: 'TT-27',
        supplier: 'CÔNG TY A',
        taxId: '0103657372',
        contractNumber: 'HD-TM27',
        signedDate: '2027-02-05',
        liquidatedDate: null,
        contractValueVnd: 500000000,
        acceptedValueVnd: 100000000,
        liquidatedValueVnd: null,
        remainingValueVnd: 400000000,
        valueInWords: 'Năm trăm triệu',
      },
    ],
    items: [
      {
        supplier: 'CÔNG TY A',
        partCode: 'TM27',
        code: 'TM27-1',
        contractNumber: 'HD-TM27',
        unit: 'Bộ',
        requestingDepartments: 'Tim mạch',
        description: 'Stent phủ thuốc',
        tradeName: 'Coroflex ISAR',
        unitPriceVnd: 10000000,
        awardedQty: 50,
        extraOptionQty: 5,
        calledQty: 10,
        executedQty: 10,
        remainingQty: 40,
        executedPercent: 20,
      },
    ],
    kpis: {
      totalPackages: 1,
      totalContractValueVnd: 500000000,
      totalItems: 1,
      parts: ['TM27'],
      suppliers: ['CÔNG TY A'],
    },
    meta: {
      spreadsheetId: 'sheet-custom-tm27',
      cachedAt: '2027-02-06T01:00:00.000Z',
    },
  };

const customHcxnFixture: Extract<TendersResponse, { status: 'OK' }> = {
  ...customVtthWithTradeNameFixture,
  source: {
    id: 'sinh-pham-2027',
    name: 'Sinh phẩm XN 2027',
    formatPreset: 'hcxn',
  },
  items: [
    {
      ...customVtthWithTradeNameFixture.items[0],
      tradeName: '',
    },
  ],
};

function renderCustomTenderPage() {
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <AuthProvider>
        <CustomTenderPage />
      </AuthProvider>
    </SWRConfig>,
  );
}

describe('/tenders/custom static query-driven tender detail page', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api/v1');
    vi.stubEnv(
      'NEXT_PUBLIC_GOOGLE_CLIENT_ID',
      'client-id.apps.googleusercontent.com',
    );
    currentSearch = 'source=goi-tim-mach-2027';
    setAuthSession('valid-token', 3600);
    writeXlsxMock.mockClear();
    toFileMock.mockClear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
    vi.unstubAllEnvs();
  });

  it('loads /tenders/sources/:id, auto-enables Tên thương mại + Lot / Date columns when vtth has tradeName, and supports ?refresh=true', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(customVtthWithTradeNameFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchSpy;

    const user = userEvent.setup();
    renderCustomTenderPage();

    await waitFor(() => {
      expect(screen.getByText('Gói Tim mạch 2027')).toBeInTheDocument();
    });

    expect(fetchSpy.mock.calls[0]?.[0]).toBe(
      'https://api.example.test/api/v1/tenders/sources/goi-tim-mach-2027',
    );
    expect(
      screen.getByRole('columnheader', { name: /tên thương mại/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Coroflex ISAR')).toBeInTheDocument();

    // Select item, enter proposed qty, export Excel with Tên thương mại + Lot / Date
    await user.click(screen.getByLabelText('Chọn TM27-1'));
    await user.type(screen.getByLabelText('Số lượng đề xuất TM27-1'), '5');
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
    expect(proposedSheet[1]?.[4]?.value).toBe('Coroflex ISAR');

    // Refresh calls ?refresh=true
    await user.click(
      screen.getByRole('button', { name: /làm mới dữ liệu/i }),
    );
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });
    expect(fetchSpy.mock.calls[1]?.[0]).toBe(
      'https://api.example.test/api/v1/tenders/sources/goi-tim-mach-2027?refresh=true',
    );
  });

  it('enables Tên thương mại column automatically when formatPreset is hcxn even if tradeName cells are blank', async () => {
    currentSearch = 'source=sinh-pham-2027';
    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(customHcxnFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    renderCustomTenderPage();

    await waitFor(() => {
      expect(screen.getByText('Sinh phẩm XN 2027')).toBeInTheDocument();
    });

    expect(
      screen.getByRole('columnheader', { name: /tên thương mại/i }),
    ).toBeInTheDocument();
  });

  it('shows clear error and back-to-list link when ?source= is missing or API returns 404', async () => {
    currentSearch = '';
    const fetchSpy = vi.fn<typeof fetch>();
    globalThis.fetch = fetchSpy;

    const { unmount } = renderCustomTenderPage();

    expect(
      screen.getByText(/chưa chọn nguồn gói thầu/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /danh sách gói thầu/i }),
    ).toHaveAttribute('href', '/tenders/list');
    expect(fetchSpy).not.toHaveBeenCalled();

    unmount();

    currentSearch = 'source=unknown-source';
    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({ message: 'Không tìm thấy nguồn dữ liệu gói thầu.' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderCustomTenderPage();

    await waitFor(() => {
      expect(
        screen.getByText(/không tìm thấy nguồn gói thầu/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole('link', { name: /danh sách gói thầu/i }),
    ).toHaveAttribute('href', '/tenders/list');
  });

  it('renders PERMISSION_DENIED card with retry and back-to-list link when user lacks access', async () => {
    currentSearch = 'source=locked-source';
    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          status: 'PERMISSION_DENIED',
          spreadsheetId: 'sheet-locked-123',
          screen: 'custom-tender',
          source: {
            id: 'locked-source',
            name: 'Gói Bị Khóa',
            formatPreset: 'vtth',
          },
          message: 'Bạn chưa được cấp quyền xem Google Sheet "Gói Bị Khóa".',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderCustomTenderPage();

    await waitFor(() => {
      expect(
        screen.getByText(/chưa có quyền xem gói bị khóa/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('sheet-locked-123')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /kiểm tra lại quyền/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /danh sách gói thầu/i }),
    ).toHaveAttribute('href', '/tenders/list');
  });

  it('keeps standard VTTH columns without Tên thương mại when vtth custom source has no tradeName', async () => {
    currentSearch = 'source=goi-vtth-thuan';
    const plainVtthFixture: Extract<TendersResponse, { status: 'OK' }> = {
      ...customVtthWithTradeNameFixture,
      source: {
        id: 'goi-vtth-thuan',
        name: 'Gói VTTH Thuần 2027',
        formatPreset: 'vtth',
      },
      items: [
        {
          supplier: 'CÔNG TY A',
          partCode: 'TM27',
          code: 'TM27-1',
          contractNumber: 'HD-TM27',
          unit: 'Bộ',
          requestingDepartments: 'Tim mạch',
          description: 'Ống thông tim',
          unitPriceVnd: 1000000,
          awardedQty: 50,
          extraOptionQty: 0,
          calledQty: 10,
          executedQty: 10,
          remainingQty: 40,
          executedPercent: 20,
        },
      ],
    };

    globalThis.fetch = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify(plainVtthFixture), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    renderCustomTenderPage();

    await waitFor(() => {
      expect(screen.getByText('Gói VTTH Thuần 2027')).toBeInTheDocument();
    });

    expect(
      screen.queryByRole('columnheader', { name: /tên thương mại/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Ống thông tim')).toBeInTheDocument();
  });
});
