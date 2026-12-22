import { describe, expect, it } from 'vitest';
import { buildCustomTendersDataset } from './custom-tenders.parser';

describe('custom-tenders.parser', () => {
  it('parses vtth preset with header at row 1, subtotal rows, and auto-detected Tên thương mại column', () => {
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
        'Gói VTTH Chuyên Khoa 2027',
        'Vật tư tim mạch',
        'TM27',
        '10/QĐ',
        '100.000.000',
        '20/QĐ',
        '21/QĐ',
        '01/02/2027',
        'Công ty A',
        '103657372',
        'HD-TM27',
        '05/02/2027',
        '',
        '100.000.000',
        '25.000.000',
        '',
        '75.000.000',
        'Một trăm triệu',
      ],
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
        'Tên thương mại',
        'Đơn giá',
        'Số lượng trúng thầu',
        'Tùy chọn mua thêm',
        'Gọi hàng',
        'Số lượng đã thực hiện',
        'Còn lại thầu',
        '% đã thực hiện',
      ],
      [],
      ['', '', '', '', '', '', '', '', '', '100.000.000', '', '', '', '', '25,00%'],
      [
        'Công ty A',
        'TM27',
        'TM27-1',
        'HD-TM27',
        'Bộ',
        'Tim mạch',
        'Stent mạch vành',
        'Coroflex ISAR',
        '10.000.000',
        '10',
        '2',
        '3',
        '2',
        '8',
        '20,00%',
      ],
    ];

    const result = buildCustomTendersDataset('vtth', contractsGrid, itemsGrid);

    expect(result.contracts).toHaveLength(1);
    expect(result.contracts[0]).toMatchObject({
      partCode: 'TM27',
      contractValueVnd: 100000000,
    });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      partCode: 'TM27',
      code: 'TM27-1',
      description: 'Stent mạch vành',
      tradeName: 'Coroflex ISAR',
      unit: 'Bộ',
      requestingDepartments: 'Tim mạch',
      unitPriceVnd: 10000000,
      awardedQty: 10,
      extraOptionQty: 2,
      calledQty: 3,
      executedQty: 2,
      remainingQty: 8,
      executedPercent: 20,
    });
  });

  it('scans rows 0..4 for Mã header regardless of row 1 vs row 2 placement and preserves HCXN & VTTH sample rules', () => {
    const hcxnContracts = [
      [
        'STT',
        'Tên gói thầu',
        'Các phần trúng thầu',
        'Quyết định phê duyệt Kế hoạch',
        'Giá gói thầu',
        'Quyết định phê duyệt KQLCNT',
        'Giá trúng thầu',
        'Thương thảo hợp đồng số.. ngày...',
        'Đơn vị cung cấp',
        'Mã Số Thuế',
        'Số Hợp đồng',
        'Ngày ký hợp đồng',
        'Ngày thanh lý hợp đồng',
        'Giá trị hợp đồng',
        'Giá trị hàng hóa đã nghiệm thu',
        'Thanh lý hợp đồng',
        'Còn lại',
        'Giá trị hợp đồng bằng chữ',
      ],
      [
        '',
        'Gói Sinh phẩm 2027',
        'Sinh phẩm xét nghiệm nhanh',
        '99/QĐ',
        '50.000.000',
        '100/QĐ',
        '50.000.000',
        '01/03/2027',
        '\nCông ty Sinh Phẩm B',
        '108538481',
        'HD-SP27',
        '10/03/2027',
        '',
        '50.000.000',
        '0',
        '',
        '50.000.000',
        'Năm mươi triệu',
      ],
    ];

    // Header sits on row 4 (index 3), metadata/subtotal rows before and after header
    const hcxnItems = [
      ['BẢNG THEO DÕI SINH PHẨM 2027'],
      ['Ngày cập nhật: 10/03/2027'],
      [],
      [
        'Đơn vị cung cấp',
        'Số hợp đồng',
        '',
        ' mã ',
        'Danh mục',
        'Tên thương mại',
        'Đơn vị tính',
        'Đơn giá',
        'Số lượng trúng thầu',
        'Tổng giá trị',
        'Số lượng gọi trong thầu',
        'Tùy chọn mua thêm 30%',
        '',
        '',
        '',
        '',
        'Số lượng đã thực hiện',
        '',
        'Còn lại',
        '',
        '% đã sử dụng',
      ],
      ['', '', '', '', '', '', '', '', '50.000.000', '', '', '', '', '', '', '', '', '', '', '', '40,00%'],
      [
        'Công ty Sinh Phẩm B',
        'HD-SP27',
        'SP27',
        'SP27-01',
        'Test nhanh Cúm A/B',
        'QuickTest Flu',
        'Hộp',
        '500.000',
        '100',
        '50.000.000',
        '40',
        '10',
        '',
        '',
        '',
        '',
        '40',
        '',
        '60',
        '',
        '40,00%',
      ],
    ];

    const hcxnResult = buildCustomTendersDataset('hcxn', hcxnContracts, hcxnItems);

    expect(hcxnResult.contracts).toHaveLength(1);
    expect(hcxnResult.contracts[0]).toMatchObject({
      stt: 1,
      supplier: 'Công ty Sinh Phẩm B',
      taxId: '0108538481',
    });
    expect(hcxnResult.items).toHaveLength(1);
    expect(hcxnResult.items[0]).toMatchObject({
      partCode: 'SP27',
      code: 'SP27-01',
      tradeName: 'QuickTest Flu',
      unit: 'Hộp',
      awardedQty: 100,
      calledQty: 40,
      extraOptionQty: 10,
      executedQty: 40,
      remainingQty: 60,
      executedPercent: 40,
    });

    // VTTH without Tên thương mại column and header at row 2 (index 1)
    const vtthItemsNoTradeName = [
      ['TỔNG HỢP VTTH'],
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
        '% đã thực hiện',
      ],
      ['', '', '', '', '', '', '', '', '100.000.000'],
      [
        'Công ty C',
        'VT27',
        'VT27-1',
        'HD-VT27',
        'Cái',
        'Ngoại',
        'Bơm tiêm 5ml',
        '1.000',
        '500',
        '0',
        '100',
        '100',
        '400',
        '20,00%',
      ],
    ];
    const vtthResult = buildCustomTendersDataset('vtth', [], vtthItemsNoTradeName);
    expect(vtthResult.items).toHaveLength(1);
    expect(vtthResult.items[0]).not.toHaveProperty('tradeName');
    expect(vtthResult.items[0]).toMatchObject({
      partCode: 'VT27',
      code: 'VT27-1',
      executedPercent: 20,
    });
  });
});
