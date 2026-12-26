import {
  buildMonthlyInvoicesSummary,
  buildTendersDataset,
} from './tenders.parser';

describe('tenders.parser', () => {
  it('excludes footer summary rows and handles duplicate Giá trị các phần headers', () => {
    const contractsGrid = [
      [
        'STT',
        'Tên gói thầu',
        'Các phần trúng thầu',
        'Phần',
        'Quyết định phê duyệt Kế hoạch',
        'Giá trị các phần',
        'Quyết định phê duyệt KQLCNT',
        'Quyết định phê duyệt KQLCNT (BV)',
        'Thương thảo hợp đồng số.. ngày...',
        'Đơn vị cung cấp',
        'Mã Số Thuế',
        'Số Hợp đồng',
        'Ngày ký hợp đồng',
        'Ngày thanh lý hợp đồng',
        'Giá trị các phần',
        'Giá trị hàng hóa đã nghiệm thu',
        'Thanh lý hợp đồng',
        'Còn lại',
        'Giá trị hợp đồng bằng chữ',
      ],
      [
        '1',
        'Gói 2026',
        'Nội soi',
        'NS26',
        '324/QĐ',
        '57.460.000',
        '368/QĐ',
        '368/QĐ',
        '15/05/2026',
        'Việt Đông',
        '500391288',
        'HD01',
        '22/5/2026',
        '',
        '60.000.000',
        '10.000.000',
        '',
        '50.000.000',
        'Sáu mươi triệu',
      ],
      ['', '', '', 'Y khoa', '', '', '', '', '', 'Y khoa', '', '', '', '', '999.999.999'],
    ];

    const itemsGrid = [
      [
        'Đơn vị cung cấp',
        '',
        'Mã',
        'Số hợp đồng',
        'Đơn vị tính',
        'Các khoa dự trù',
        'Danh mục',
        'Đơn giá',
        'Số lượng trúng thầu',
        'Tùy chọn mua thêm',
        'Gọi hàng',
        'Số lượng đã thực hiện',
        'Còn lại thầu',
        '% đã thực hiện ',
      ],
      [],
      [],
      ['', '', '', '', '', '', '', '', '5.579.891.064', '', '', '', '', '38,15%'],
      [
        'Việt Đông',
        'NS26',
        'NS26-1',
        'HD01',
        'Cái',
        '',
        'Thòng lọng',
        '500.000',
        '5',
        '',
        '',
        '0',
        '5',
        '0,00%',
      ],
    ];

    const result = buildTendersDataset(contractsGrid, itemsGrid);

    expect(result.contracts).toHaveLength(1);
    expect(result.contracts[0]).toMatchObject({
      stt: 1,
      partCode: 'NS26',
      taxId: '0500391288',
      plannedValueVnd: 57460000,
      contractValueVnd: 60000000,
      signedDate: '2026-05-22',
    });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      code: 'NS26-1',
      executedPercent: 0,
    });
    expect(result.items[0]).not.toHaveProperty('exhaustionAlertQty');
    expect(result.items[0]).not.toHaveProperty('exhaustionAlertStatus');
    expect(result.kpis).toEqual({
      totalPackages: 1,
      totalContractValueVnd: 60000000,
      totalItems: 1,
      parts: ['NS26'],
      suppliers: ['Việt Đông'],
    });
  });

  it('reads remainingValueVnd from column Q when header uses variant wording or is unrecognized on Thong tin cac phan', () => {
    const baseHeaders = [
      'STT',
      'Tên gói thầu',
      'Các phần trúng thầu',
      'Phần',
      'Quyết định phê duyệt Kế hoạch',
      'Giá trị các phần',
      'Quyết định phê duyệt KQLCNT',
      'Quyết định phê duyệt KQLCNT (BV)',
      'Thương thảo hợp đồng số.. ngày...',
      'Đơn vị cung cấp',
      'Mã Số Thuế',
      'Số Hợp đồng',
      'Ngày ký hợp đồng',
      'Ngày thanh lý hợp đồng',
      'Giá trị các phần',
      'Giá trị hàng hóa đã nghiệm thu',
    ];

    const variantHeaders = [
      ...baseHeaders,
      'Giá trị\ncòn lại của gói thầu', // Col Q (index 16)
      'Giá trị hợp đồng bằng chữ', // Col R (index 17)
    ];

    const fallbackHeaders = [
      ...baseHeaders,
      'Số dư chưa nghiệm thu', // Col Q (index 16) - unrecognized header -> fallback index 16
      '999.999.999', // Col R (index 17) - must NOT be picked when falling back to Q
    ];

    const row = [
      '1',
      'Mua sắm vật tư tiêu hao sử dụng trong y tế năm 2026',
      'Nội soi',
      'NS26',
      '324/QĐ',
      '60.000.000',
      '368/QĐ-BV ngày 19/05/2026',
      '368/QĐ-BV ngày 19/05/2026',
      '15/05/2026',
      'Việt Đông',
      '500391288',
      'HD01',
      '22/5/2026',
      '',
      '60.000.000',
      '15.000.000',
      '45.000.000', // Col Q (index 16)
      'Bốn mươi lăm triệu', // Col R (index 17)
    ];

    const variantResult = buildTendersDataset([variantHeaders, row], []);
    expect(variantResult.contracts[0]).toMatchObject({
      remainingValueVnd: 45000000,
      liquidatedValueVnd: null,
    });

    const fallbackRow = [...row];
    fallbackRow[17] = '999.999.999';
    const fallbackResult = buildTendersDataset([fallbackHeaders, fallbackRow], []);
    expect(fallbackResult.contracts[0]).toMatchObject({
      remainingValueVnd: 45000000,
      liquidatedValueVnd: null,
    });
  });

  it('aggregates monthly invoice amounts from Hoa don - VT and Hoá đơn HC while ignoring footer totals and dateless rows', () => {
    const vtGrid: string[][] = [
      [
        'STT',
        'Hoá đơn',
        'Ngày xuất hoá đơn',
        'Đơn vị',
        'Số tiền hoá đơn',
        'Đơn vị cung cấp',
      ],
      ['1', '1647', '29/05/2026', 'LL', '128.805.000', 'Công ty TNHH Lê Lợi'],
      ['2', '1648', '29/05/2026', 'LL', '65.210.000', 'Công ty TNHH Lê Lợi'],
      ['3', '1719', '04/06/2026', 'LL', '25.284.000', 'Công ty TNHH Lê Lợi'],
      ['86', '', '', '', '', ''],
    ];

    const hcGrid: string[][] = [
      [
        'STT',
        'Số hoá đơn',
        'Ngày hoá đơn',
        'Công ty ',
        'Số tiền',
        'Đơn vị cung cấp',
      ],
      ['1', '00000265', '19/05/2026', 'PN', '125.700.000', 'Phan Nguyễn'],
      ['2', '00000321', '08/06/2026', 'PN', '82.200.000', 'Phan Nguyễn'],
      ['3', '00000386', '07/07/2026', 'PN', '245.000.000', 'Phan Nguyễn'],
      ['68', '', '', '', '0', ''],
      ['', '', '', '', '3.600.482.794', ''],
    ];

    const summary = buildMonthlyInvoicesSummary(vtGrid, hcGrid);

    expect(summary.months).toEqual([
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
      {
        month: '2026-07',
        vtAmountVnd: 0,
        hcAmountVnd: 245000000,
        vtCount: 0,
        hcCount: 1,
        totalAmountVnd: 245000000,
      },
    ]);
    expect(summary.totals).toEqual({
      vtAmountVnd: 219299000,
      hcAmountVnd: 452900000,
      totalAmountVnd: 672199000,
    });
  });
});
