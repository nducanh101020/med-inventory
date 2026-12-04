import {
  buildMainHistory,
  buildMainWarehouseDataset,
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
