import { buildTendersDataset } from './tenders.parser';

describe('tenders.parser', () => {
  it('excludes footer summary rows and handles duplicate Giá trị các phần headers', () => {
    const contractsGrid = [
      [
        'STT',
        'Tên gói thầu',
        'Các phần trúng thầu',
        'Phần',
        'QĐ KH',
        'Giá trị các phần',
        'QĐ KQLCNT',
        'QĐ BV',
        'Thương thảo',
        'Đơn vị cung cấp',
        'Mã Số Thuế',
        'Số Hợp đồng',
        'Ngày ký',
        'Ngày TL',
        'Giá trị các phần',
        'Nghiệm thu',
        'Thanh lý',
        'Còn lại',
        'Bằng chữ',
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
      ['Đơn vị cung cấp', '', 'Mã', 'Số hợp đồng', 'ĐVT', 'Khoa', 'Danh mục', 'Đơn giá', 'SL trúng', 'Mua thêm', 'Gọi hàng', 'Đã TH', 'Còn lại', '% đã thực hiện '],
      [],
      [],
      ['', '', '', '', '', '', '', '', '5.579.891.064', '', '', '', '', '38,15%'],
      ['Việt Đông', 'NS26', 'NS26-1', 'HD01', 'Cái', '', 'Thòng lọng', '500.000', '5', '', '', '0', '5', '0,00%'],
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
      exhaustionAlertQty: null,
      exhaustionAlertStatus: 'UNLINKED',
    });
    expect(result.kpis).toEqual({
      totalPackages: 1,
      totalContractValueVnd: 60000000,
      totalItems: 1,
      parts: ['NS26'],
      suppliers: ['Việt Đông'],
    });
  });
});
