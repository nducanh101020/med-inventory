import {
  buildMainHistory,
  buildMainMonthlyDepartmentReport,
  buildMainWarehouseDataset,
  parseMainCatalog,
  parseMainDepartmentUsage,
} from './main-warehouse.parser';

const SAMPLE_TONG_HOP: string[][] = [
  ['BÁO CÁO TỒN KHO CHÍNH'],
  [],
  [
    'Mã VT',
    'Tên dùng chung',
    'Tên thương mại',
    'Quy cách',
    'ĐVT',
    'Tồn đầu',
    'Nhập',
    'Xuất',
    'Tồn cuối',
    'Giá trị tồn cuối',
    'Số hợp đồng',
  ],
  [
    '  BỘ 001 ',
    'Bộ dụng cụ mở khí quản',
    'Canuy mở khí quản số 7',
    'Hộp 1 bộ',
    'Bộ',
    '10',
    '5',
    '0',
    '15',
    '750.000,00',
    'HD26-01',
  ],
  [
    'URE019',
    'Dây dẫn niệu quản',
    'Dây JJ 6Fr',
    'Cái',
    'Cái',
    '20',
    '10',
    '25',
    '5',
    '1.250.000',
    'HD26-02',
  ],
  [
    'BAN057',
    'Băng cuộn y tế',
    'Băng cuộn 10cm',
    'Cuộn',
    'Cuộn',
    '10',
    '0',
    '10',
    '0',
    '0',
    'HD26-03',
  ],
  [
    'MAY001',
    'Giấy in nhiệt 5,5 cm',
    'Giấy in nhiệt',
    'Cuộn',
    'Cuộn',
    '30',
    '0',
    '5',
    '25',
    '250.000',
    'HD26-04',
  ],
  [
    'KIM010',
    'Kim luồn tĩnh mạch',
    'Kim luồn 20G',
    'Cái',
    'Cái',
    '100',
    '50',
    '20',
    '130',
    '650.000',
    'HD26-05',
  ],
  ['Tổng cộng', '', '', '', '', '', '', '', '175', '2.900.000', ''],
];

const SAMPLE_NHAP_KHO: string[][] = [
  [
    'STT',
    'Ngày nhập',
    'Số hóa đơn',
    'Số chứng từ',
    'ID vật tư',
    'Tên vật tư / hóa chất',
    'Lô date',
    'Hạn sử dụng',
    ' Số lượng ',
    ' Đơn giá ',
    ' Thành tiền ',
    'Đơn vị tính',
  ],
  [
    '1',
    '01/09/2026',
    'INV-01',
    'PN-01',
    'bộ 001',
    'Bộ dụng cụ mở khí quản',
    'L01',
    '15/11/2026',
    '  5 ',
    ' 50.000 ',
    ' 250.000 ',
    'Bộ',
  ],
  [
    '2',
    '01/09/2026',
    'INV-02',
    'PN-02',
    'URE019',
    'Dây dẫn niệu quản',
    'L02',
    '31/12/2050',
    '5',
    '250.000',
    '1.250.000',
    'Cái',
  ],
  [
    '3',
    '15/09/2026',
    'INV-03',
    'PN-03',
    'URE019',
    'Dây dẫn niệu quản',
    'L03',
    '01/02/2027',
    '5',
    '250.000',
    '1.250.000',
    'Cái',
  ],
  [
    '4',
    '16/09/2026',
    'INV-04',
    'PN-04',
    'URE019',
    'Dây dẫn niệu quản',
    'L04',
    '15/04/2027',
    '5',
    '250.000',
    '1.250.000',
    'Cái',
  ],
  [
    '5',
    '01/08/2026',
    'INV-05',
    'PN-05',
    'BAN057',
    'Băng cuộn y tế',
    'L05',
    '01/10/2026',
    '10',
    '10.000',
    '100.000',
    'Cuộn',
  ],
  [
    '6',
    '01/08/2026',
    'INV-06',
    'PN-06',
    'MAY001',
    'Giấy in nhiệt 5,5 cm',
    'L06',
    '31/12/2050',
    '30',
    '10.000',
    '300.000',
    'Cuộn',
  ],
  [
    '7',
    '01/09/2026',
    'INV-07',
    'PN-07',
    'KIM010',
    'Kim luồn tĩnh mạch',
    'L07',
    '01/05/2027',
    '50',
    '5.000',
    '250.000',
    'Cái',
  ],
  [
    '8',
    '01/09/2026',
    'INV-08',
    'PN-08',
    'KIM020',
    'Kim châm cứu',
    'L08',
    '01/09/2027',
    '10',
    '5.000',
    '50.000',
    'Cái',
  ],
  [' ', ' ', ' ', ' ', '   ', '   ', '   ', ' ', '  ', '  ', '  ', ' '],
];

const SAMPLE_XUAT_KHO: string[][] = [
  [
    'STT',
    'Ngày sử dụng',
    'Số phiếu',
    'ID VT',
    'Tên vật tư / hóa chất',
    'Loại vật tư',
    'Khoa phòng',
    'Đơn vị tính',
    'Số lượng sử dụng',
    'Đơn giá',
    'Giá trị sử dụng',
    'Ghi chú',
  ],
  [
    '1',
    '10/09/2026',
    'PX-01',
    'ure019',
    'Dây dẫn niệu quản',
    'Vật tư',
    'Khoa Ngoại',
    'Cái',
    '  10 ',
    ' 250.000 ',
    ' 2.500.000 ',
    'Xuất sử dụng',
  ],
  [
    '2',
    '25/09/2026',
    'PX-02',
    'URE019',
    'Dây dẫn niệu quản',
    'Vật tư',
    'Kho lẻ tây y',
    'Cái',
    '15',
    '250.000',
    '3.750.000',
    'Bổ sung kho lẻ',
  ],
  ['   ', ' ', ' ', '  ', ' ', ' ', ' ', ' ', '  ', '  ', '  ', ' '],
];

const SAMPLE_DM_VAT_TU: string[][] = [
  ['DANH MỤC VẬT TƯ - KHO CHÍNH'],
  [],
  [
    'Mã VT',
    'Tên dùng chung',
    'Tên thương mại',
    'Quy cách',
    'ĐVT',
    'Tồn đầu',
    'Nhập',
    'Xuất',
    'Tồn cuối',
    'Giá trị tồn cuối',
    'Loại vật tư',
  ],
  [
    '  BỘ 001 ',
    'Bộ dụng cụ mở khí quản',
    'Canuy mở khí quản số 7',
    'Hộp 1 bộ',
    'Bộ',
    '10',
    '5',
    '0',
    '15',
    '750.000,00',
    'Vật tư',
  ],
  [
    'ure019',
    'Dây dẫn niệu quản',
    'Dây JJ 6Fr',
    'Cái',
    'Cái',
    '20',
    '10',
    '25',
    '5',
    '1.250.000',
    'Vật tư y dụng cụ khác',
  ],
  [
    'BAN057',
    'Băng cuộn y tế',
    'Băng cuộn 10cm',
    'Cuộn',
    'Cuộn',
    '10',
    '0',
    '10',
    '0',
    '0',
    'Hóa chất',
  ],
  [
    'MAY001',
    'Giấy in nhiệt 5,5 cm',
    'Giấy in nhiệt',
    'Cuộn',
    'Cuộn',
    '30',
    '0',
    '5',
    '25',
    '250.000',
    '',
  ],
  [
    'KIM010',
    'Kim luồn tĩnh mạch',
    'Kim luồn 20G',
    'Cái',
    'Cái',
    '100',
    '50',
    '20',
    '130',
    '650.000',
    'Vật tư',
  ],
];

function buildCatalogGrid(headers: string[], rows: string[][]): string[][] {
  return [['DANH MỤC VẬT TƯ - KHO CHÍNH'], [], headers, ...rows];
}

describe('main-warehouse.parser', () => {
  it('parses TongHop, picks earliest non-2050 expiry from NhapKho, and classifies 5 expiry + 3 stock tiers', () => {
    const dataset = buildMainWarehouseDataset(
      SAMPLE_TONG_HOP,
      SAMPLE_NHAP_KHO,
      '2026-12-04',
    );

    expect(dataset.items).toHaveLength(5);

    const [bo001, ure019, ban057, may001, kim010] = dataset.items;

    expect(bo001).toMatchObject({
      maVt: 'BỘ 001',
      tenDungChung: 'Bộ dụng cụ mở khí quản',
      tenThuongMai: 'Canuy mở khí quản số 7',
      closingQty: 15,
      closingValueVnd: 750000,
      nearestInboundExpiry: '2026-11-15',
      expiryAlertStatus: 'EXPIRED',
      stockStatus: 'OK',
    });

    expect(ure019).toMatchObject({
      maVt: 'URE019',
      nearestInboundExpiry: '2027-02-01',
      daysUntilExpiry: 59,
      expiryAlertStatus: 'CRITICAL_3M',
      stockStatus: 'LOW_STOCK',
    });

    expect(ban057).toMatchObject({
      maVt: 'BAN057',
      closingQty: 0,
      expiryAlertStatus: 'NONE_LONG_TERM',
      stockStatus: 'OUT_OF_STOCK',
    });

    expect(may001).toMatchObject({
      maVt: 'MAY001',
      nearestInboundExpiry: null,
      daysUntilExpiry: null,
      expiryAlertStatus: 'NONE_LONG_TERM',
      stockStatus: 'OK',
    });

    expect(kim010).toMatchObject({
      maVt: 'KIM010',
      nearestInboundExpiry: '2027-05-01',
      daysUntilExpiry: 148,
      expiryAlertStatus: 'WARNING_6M',
      stockStatus: 'OK',
    });

    expect(dataset.kpis).toEqual({
      totalItems: 5,
      totalClosingValueVnd: 2900000,
      expiredCount: 1,
      critical3mCount: 1,
      warning6mCount: 1,
      outOfStockCount: 1,
      lowStockCount: 1,
    });
  });

  it('classifies >180 day valid expiry as OK and builds dual-tab NhapKho/XuatKho history with case-insensitive join', () => {
    const tongHop = [
      ...SAMPLE_TONG_HOP.slice(0, -1),
      [
        'KIM020',
        'Kim châm cứu',
        'Kim 0.25x25',
        'Hộp',
        'Cái',
        '0',
        '10',
        '0',
        '10',
        '50.000',
        'HD26-06',
      ],
    ];

    const dataset = buildMainWarehouseDataset(
      tongHop,
      SAMPLE_NHAP_KHO,
      '2026-12-04',
    );
    const kim020 = dataset.items.find((i) => i.maVt === 'KIM020');
    expect(kim020?.expiryAlertStatus).toBe('OK');

    const history = buildMainHistory(
      tongHop,
      SAMPLE_NHAP_KHO,
      SAMPLE_XUAT_KHO,
      'ure019',
      '2026-12-04',
    );

    expect(history.item?.maVt).toBe('URE019');
    expect(history.inboundReceipts.map((r) => r.lotNumber)).toEqual([
      'L04',
      'L03',
      'L02',
    ]);
    expect(history.outboundDispatches.map((d) => d.voucherNo)).toEqual([
      'PX-02',
      'PX-01',
    ]);
    expect(history.totals).toEqual({
      inboundCount: 3,
      totalInboundQty: 15,
      totalInboundValueVnd: 3750000,
      outboundCount: 2,
      totalOutboundQty: 25,
      totalOutboundValueVnd: 6250000,
    });

    const filtered = buildMainHistory(
      tongHop,
      SAMPLE_NHAP_KHO,
      SAMPLE_XUAT_KHO,
      'URE019',
      '2026-12-04',
      { from: '2026-09-15', to: '2026-09-30', department: 'Kho lẻ tây y' },
    );
    expect(filtered.inboundReceipts).toHaveLength(2);
    expect(filtered.outboundDispatches).toHaveLength(1);
    expect(filtered.outboundDispatches[0].department).toBe('Kho lẻ tây y');
  });
});

describe('main-warehouse catalogue parser (DM_VatTu)', () => {
  it('detects the header row below the title rows and maps Mã VT to Loại vật tư', () => {
    const result = parseMainCatalog(SAMPLE_DM_VAT_TU);

    expect(result.warning).toBeNull();
    expect(result.catalog.size).toBe(5);
    expect(result.catalog.get('BỘ 001')).toBe('Vật tư');
    expect(result.catalog.get('URE019')).toBe('Vật tư y dụng cụ khác');
    expect(result.catalog.get('BAN057')).toBe('Hóa chất');
    expect(result.catalog.get('MAY001')).toBe('');
    expect(result.catalog.get('KIM010')).toBe('Vật tư');
  });

  it.each(['Mã VT', 'ID VT', 'Mã vật tư'])(
    'accepts "%s" as the catalogue key column',
    (keyHeader) => {
      const result = parseMainCatalog(
        buildCatalogGrid([keyHeader, 'Tên vật tư', 'Loại vật tư'], [
          ['ure019', 'Dây dẫn niệu quản', 'Vật tư'],
        ]),
      );

      expect(result.warning).toBeNull();
      expect(result.catalog.get('URE019')).toBe('Vật tư');
    },
  );

  it.each(['Loại vật tư', 'Loại vật tư, hóa chất'])(
    'accepts "%s" as the catalogue category column',
    (categoryHeader) => {
      const result = parseMainCatalog(
        buildCatalogGrid(['Mã VT', 'Tên vật tư', categoryHeader], [
          ['ure019', 'Dây dẫn niệu quản', 'Hóa chất'],
        ]),
      );

      expect(result.warning).toBeNull();
      expect(result.catalog.get('URE019')).toBe('Hóa chất');
    },
  );

  it('normalises the join key (trim + upper case) while keeping Vietnamese diacritics', () => {
    const result = parseMainCatalog(
      buildCatalogGrid(['Mã VT', 'Loại vật tư'], [
        ['  bộ 001  ', 'Vật tư'],
        ['ure019', 'Vật tư'],
      ]),
    );

    expect(result.catalog.get('BỘ 001')).toBe('Vật tư');
    expect(result.catalog.get('URE019')).toBe('Vật tư');
  });

  it('keeps the first row when the same code appears twice in the catalogue', () => {
    const result = parseMainCatalog(
      buildCatalogGrid(['Mã VT', 'Loại vật tư'], [
        ['ure019', 'Vật tư'],
        ['URE019', 'Hóa chất'],
      ]),
    );

    expect(result.catalog.size).toBe(1);
    expect(result.catalog.get('URE019')).toBe('Vật tư');
  });

  it('maps a blank category cell to an empty string', () => {
    const result = parseMainCatalog(
      buildCatalogGrid(['Mã VT', 'Loại vật tư'], [['ure019', '']]),
    );

    expect(result.warning).toBeNull();
    expect(result.catalog.get('URE019')).toBe('');
  });

  it('returns an empty catalogue and names the missing key column instead of throwing', () => {
    const result = parseMainCatalog(
      buildCatalogGrid(['Tên vật tư', 'Loại vật tư'], [
        ['Dây dẫn niệu quản', 'Vật tư'],
      ]),
    );

    expect(result.catalog.size).toBe(0);
    expect(result.warning).toContain('DM_VatTu');
    expect(result.warning).toContain('Mã VT');
  });

  it('returns an empty catalogue and names the missing category column instead of throwing', () => {
    const result = parseMainCatalog(
      buildCatalogGrid(['Mã VT', 'Tên vật tư'], [['ure019', 'Dây dẫn niệu quản']]),
    );

    expect(result.catalog.size).toBe(0);
    expect(result.warning).toContain('DM_VatTu');
    expect(result.warning).toContain('Loại vật tư');
  });
});

describe('main-warehouse dataset category enrichment', () => {
  it('fills every item category from the catalogue', () => {
    const { catalog } = parseMainCatalog(SAMPLE_DM_VAT_TU);

    const dataset = buildMainWarehouseDataset(
      SAMPLE_TONG_HOP,
      SAMPLE_NHAP_KHO,
      '2026-12-04',
      catalog,
    );

    const byCode = new Map(dataset.items.map((item) => [item.maVt, item]));
    expect(byCode.get('BỘ 001')?.category).toBe('Vật tư');
    expect(byCode.get('URE019')?.category).toBe('Vật tư y dụng cụ khác');
    expect(byCode.get('BAN057')?.category).toBe('Hóa chất');
    expect(byCode.get('KIM010')?.category).toBe('Vật tư');
  });

  it('leaves the category empty for codes missing from the catalogue', () => {
    const { catalog } = parseMainCatalog(
      buildCatalogGrid(['Mã VT', 'Loại vật tư'], [
        ['  BỘ 001 ', 'Vật tư'],
      ]),
    );

    const dataset = buildMainWarehouseDataset(
      SAMPLE_TONG_HOP,
      SAMPLE_NHAP_KHO,
      '2026-12-04',
      catalog,
    );

    const byCode = new Map(dataset.items.map((item) => [item.maVt, item]));
    expect(byCode.get('BỘ 001')?.category).toBe('Vật tư');
    expect(byCode.get('URE019')?.category).toBe('');
    expect(byCode.get('MAY001')?.category).toBe('');
  });

  it('keeps every item category empty when no catalogue is supplied', () => {
    const dataset = buildMainWarehouseDataset(
      SAMPLE_TONG_HOP,
      SAMPLE_NHAP_KHO,
      '2026-12-04',
    );

    expect(dataset.items).toHaveLength(5);
    expect(dataset.items.every((item) => item.category === '')).toBe(true);
  });

  it('parses BC_SU_DUNG_CAC_KHOA_KHO_CHINH AA1:AF rows, computes missing row totals, and excludes Tổng cộng', () => {
    const grid: string[][] = [
      [
        'II. TỔNG HỢP THEO KHOA PHÒNG - VẬT TƯ - HÓA CHẤT STT',
        'Khoa phòng',
        'Giá trị sử dụng vật tư',
        'Giá trị sử dụng y dụng cụ',
        'Giá trị sử dụng hóa chất',
        'Tổng cộng',
      ],
      ['1', 'Khoa Khám bệnh', '10.507.000', '0', '350.000', ''],
      ['2', 'Khoa Xét nghiệm', '43.208.000', '0', '588.415.739', ''],
      ['3', 'Khoa Gây mê hồi sức', '16.493.750', '25.310.000', '3.200.000', ''],
      ['4', 'Khoa Phục hồi chức năng', '0', '0', '0', ''],
      ['', 'Tổng cộng', '70.208.750', '25.310.000', '591.965.739', '687.484.489'],
    ];

    const result = parseMainDepartmentUsage(grid);

    expect(result.items).toHaveLength(4);
    expect(result.items[0]).toEqual({
      department: 'Khoa Xét nghiệm',
      supplyValueVnd: 43208000,
      instrumentValueVnd: 0,
      chemicalValueVnd: 588415739,
      totalValueVnd: 631623739,
    });
    expect(result.items[1]).toEqual({
      department: 'Khoa Gây mê hồi sức',
      supplyValueVnd: 16493750,
      instrumentValueVnd: 25310000,
      chemicalValueVnd: 3200000,
      totalValueVnd: 45003750,
    });
    expect(result.totals).toEqual({
      supplyValueVnd: 70208750,
      instrumentValueVnd: 25310000,
      chemicalValueVnd: 591965739,
      totalValueVnd: 687484489,
    });
  });

  it('builds 2-sheet monthly department report from XuatKho, excluding Kho lẻ transfers and enriching category from catalog', () => {
    const xuatKhoGrid: string[][] = [
      [
        'STT',
        'Ngày sử dụng',
        'Số phiếu',
        'ID VT',
        'Tên vật tư / hóa chất',
        'Loại vật tư',
        'Khoa phòng',
        'Đơn vị tính',
        'Số lượng sử dụng',
        'Đơn giá',
        'Giá trị sử dụng',
        'Ghi chú',
      ],
      ['1', '05/11/2026', 'PX-01', 'URE019', 'Dây JJ', '', 'Khoa Ngoại', 'Cái', '2', '100.000', '200.000', ''],
      ['2', '12/11/2026', 'PX-02', 'ure019', 'Dây JJ', '', 'Khoa Ngoại', 'Cái', '3', '100.000', '300.000', ''],
      ['3', '15/11/2026', 'PX-03', 'BỘ 001', 'Canuy', 'Vật tư', 'Khoa Nội', 'Bộ', '5', '100.000', '500.000', ''],
      ['4', '18/11/2026', 'PX-04', 'BỘ 001', 'Canuy', 'Vật tư', 'Kho lẻ tây y', 'Bộ', '10', '100.000', '1.000.000', ''],
      ['5', '02/12/2026', 'PX-05', 'BAN057', 'Cồn', 'Hóa chất', 'Khoa Sản', 'Chai', '4', '50.000', '200.000', ''],
    ];

    const { catalog } = parseMainCatalog(
      buildCatalogGrid(['Mã VT', 'Loại vật tư'], [['URE019', 'Hóa chất']]),
    );

    const report = buildMainMonthlyDepartmentReport(xuatKhoGrid, catalog, '2026-11');

    expect(report.availableMonths).toEqual(['2026-12', '2026-11']);
    expect(report.selectedMonth).toBe('2026-11');
    expect(report.summaryRows).toEqual([
      {
        department: 'Khoa Ngoại',
        distinctItemCount: 1,
        dispatchCount: 2,
        totalQty: 5,
        totalValueVnd: 500000,
        sharePercent: 50,
      },
      {
        department: 'Khoa Nội',
        distinctItemCount: 1,
        dispatchCount: 1,
        totalQty: 5,
        totalValueVnd: 500000,
        sharePercent: 50,
      },
    ]);
    expect(report.detailRows).toEqual([
      {
        department: 'Khoa Ngoại',
        maVt: 'URE019',
        itemName: 'Dây JJ',
        unit: 'Cái',
        category: 'Hóa chất',
        totalQty: 5,
        totalValueVnd: 500000,
      },
      {
        department: 'Khoa Nội',
        maVt: 'BỘ 001',
        itemName: 'Canuy',
        unit: 'Bộ',
        category: 'Vật tư',
        totalQty: 5,
        totalValueVnd: 500000,
      },
    ]);
  });
});
