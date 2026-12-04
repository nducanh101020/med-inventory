import {
  buildRetailHistory,
  buildRetailWarehouseDataset,
  extractNoteBadges,
} from './retail-warehouse.parser';

const SAMPLE_XNT_KHOLE: string[][] = [
  ['I. TỔNG HỢP THEO VẬT TƯ / HÓA CHẤT'],
  [],
  [],
  [],
  ['BÁO CÁO KHO LẺ'],
  [
    'ID VT',
    'Tên vật tư / hóa chất',
    'Loại vật tư',
    'ĐVT',
    'Đơn giá',
    'Tồn đầu kỳ',
    'Nhập trong kỳ',
    'Khoa Khám bệnh',
    'Khoa Nội',
    'Khoa Ngoại',
    'Khoa Gây mê hồi sức',
    'Khoa Phục hồi chức năng',
    'Khoa Sản',
    'Khoa Hồi sức chống độc',
    'Khoa Lão khoa',
    'Khoa Nhi',
    'Khoa Châm cứu',
    'Khoa Ngũ Quan',
    'Phòng khám A',
    'Tổng hoàn trả',
    'Số lượng sử dụng kho lẻ',
    ' Giá trị sử dụng ',
    'Tồn cuối kỳ',
    'Giá trị tồn cuối',
    'Tồn gốc KL (01/10)',
    'STT',
  ],
  [
    'BOM049',
    ' Bơm tiêm MPV 5ml ',
    '',
    'Cái',
    '819',
    '1.000',
    '0',
    '0',
    '0',
    '370',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '81',
    '0',
    '0',
    '451',
    '369.369',
    '549',
    '449.631',
    '1.000',
    '1',
  ],
  [
    'DMC013',
    'Băng dán cá nhân A',
    'Vật tư',
    'Cái',
    '380',
    '10',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '',
    '0',
    '  -   ',
    '10',
    '3.800',
    '10',
    '2',
  ],
  [
    'DMC013',
    'Băng dán cá nhân B',
    'Vật tư',
    'Hộp',
    '10.000',
    '5',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '',
    '0',
    '0',
    '5',
    '50.000',
    '5',
    '3',
  ],
  [],
  [
    'TỔNG CỘNG TOÀN VIỆN',
    '',
    '',
    '',
    '',
    '',
    '',
    '0',
    '0',
    '370',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '0',
    '81',
    '0',
    '0',
    '451',
    '369.369',
    '564',
    '503.431',
  ],
];

const SAMPLE_RETAIL_HISTORY: string[][] = [
  [
    'STT',
    'Ngày sử dụng',
    'Số phiếu',
    'ID VT',
    'Tên vật tư / hóa chất',
    'Loại vật tư',
    'Khoa phòng',
    'Số lượng sử dụng',
    'Số lượng xuất chưa hoàn',
    'Đơn giá',
    'Giá trị sử dụng',
    'Người nhập',
    'Ghi chú',
    'Ma_DMC',
    'Ten_danhmuc_DungChung',
  ],
  [
    '1',
    '31/10/2026',
    '1',
    'bom049',
    'Bơm tiêm MPV 5ml',
    'Vật tư',
    'Khoa Ngoại',
    '370',
    '  370 ',
    '  819 ',
    '  303.030 ',
    'An',
    'Cấp bổ sung Tủ trực Ngoại',
    'DMC037',
    'Bơm tiêm 5ml',
  ],
  [
    '2',
    '02/11/2026',
    '2',
    'BOM049',
    'Bơm tiêm MPV 5ml',
    'Vật tư',
    'Khoa Ngũ Quan',
    '81',
    '  81 ',
    '  819 ',
    '  66.339 ',
    'Bình',
    'Chuyển RHM + TMH, da lieu',
    'DMC037',
    'Bơm tiêm 5ml',
  ],
];

describe('retail-warehouse.parser', () => {
  it('parses XNT_KHOLE row 6 headers, separates TỔNG CỘNG TOÀN VIỆN, preserves duplicate ID VT, and joins nhap_su_dung kho le cost', () => {
    const dataset = buildRetailWarehouseDataset(
      SAMPLE_XNT_KHOLE,
      SAMPLE_RETAIL_HISTORY,
      { from: '2026-10-01', to: '2026-11-30' },
    );

    expect(dataset.items).toHaveLength(3);
    expect(dataset.items[0]).toMatchObject({
      idVt: 'BOM049',
      name: 'Bơm tiêm MPV 5ml',
      category: 'Chưa phân loại',
      totalAmountVnd: 369369,
      sheetUsageValueVnd: 369369,
      closingQty: 549,
    });
    expect(dataset.items[1].rowKey).not.toBe(dataset.items[2].rowKey);
    expect(dataset.items[1].sheetUsageValueVnd).toBeNull();
    expect(dataset.kpis).toMatchObject({
      totalItems: 3,
      totalUsageQty: 451,
      totalUsageValueVnd: 369369,
      totalClosingValueVnd: 503431,
      categories: ['Chưa phân loại', 'Vật tư'],
    });
    expect(dataset.kpis.departments).toHaveLength(12);
  });

  it('filters totalAmountVnd and drill-down transactions by date range and extracts column M badges', () => {
    const filteredDataset = buildRetailWarehouseDataset(
      SAMPLE_XNT_KHOLE,
      SAMPLE_RETAIL_HISTORY,
      { from: '2026-11-01', to: '2026-11-30' },
    );
    expect(filteredDataset.items[0].totalAmountVnd).toBe(66339);

    const history = buildRetailHistory(
      SAMPLE_XNT_KHOLE,
      SAMPLE_RETAIL_HISTORY,
      'bom049',
    );
    expect(history.transactions).toHaveLength(2);
    expect(history.transactions[0]).toMatchObject({
      idVt: 'bom049',
      date: '2026-10-31',
      issuedQty: 370,
      unreturnedQty: 370,
      usageValueVnd: 303030,
      note: 'Cấp bổ sung Tủ trực Ngoại',
      noteBadges: ['Tủ trực'],
    });
    expect(history.transactions[1].noteBadges).toEqual([
      'Da liễu',
      'RHM',
      'TMH',
    ]);
    expect(history.totals).toEqual({
      transactionCount: 2,
      totalIssuedQty: 451,
      totalUnreturnedQty: 451,
      totalUsageValueVnd: 369369,
    });
    expect(history.departmentBreakdown).toHaveLength(12);
    expect(extractNoteBadges('DA LIỄU - tủ trực')).toEqual([
      'Da liễu',
      'Tủ trực',
    ]);

    const deptFiltered = buildRetailHistory(
      SAMPLE_XNT_KHOLE,
      SAMPLE_RETAIL_HISTORY,
      'bom049',
      { department: 'khoa ngoại' },
    );
    expect(deptFiltered.transactions).toHaveLength(1);
    expect(deptFiltered.transactions[0].department).toBe('Khoa Ngoại');
    expect(deptFiltered.totals.totalUsageValueVnd).toBe(303030);
  });

  it('preserves department column alignment when an empty header column appears in H..S', () => {
    const gridWithBlankDeptCol: string[][] = [
      [
        'ID VT',
        'Tên vật tư / hóa chất',
        'Loại vật tư',
        'ĐVT',
        'Đơn giá',
        'Tồn đầu kỳ',
        'Nhập trong kỳ',
        'Khoa Khám bệnh',
        '',
        'Khoa Ngoại',
        'Tổng hoàn trả',
        'Số lượng sử dụng kho lẻ',
        'Giá trị sử dụng',
        'Tồn cuối kỳ',
        'Giá trị tồn cuối',
        'Tồn gốc KL (01/10)',
        'STT',
      ],
      [
        'BOM049',
        'Bơm tiêm MPV 5ml',
        'Vật tư',
        'Cái',
        '819',
        '100',
        '0',
        '12',
        '999',
        '370',
        '0',
        '382',
        '312.858',
        '0',
        '0',
        '100',
        '1',
      ],
    ];

    const dataset = buildRetailWarehouseDataset(gridWithBlankDeptCol, []);
    expect(dataset.kpis.departments).toEqual(['Khoa Khám bệnh', 'Khoa Ngoại']);
    expect(dataset.items[0].departments).toEqual({
      'Khoa Khám bệnh': 12,
      'Khoa Ngoại': 370,
    });
  });
});
