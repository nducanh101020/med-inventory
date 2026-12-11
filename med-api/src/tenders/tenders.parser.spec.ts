import { buildTendersDataset } from './tenders.parser';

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
});
