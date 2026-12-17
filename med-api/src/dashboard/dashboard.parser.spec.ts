import { describe, expect, it } from 'vitest';
import {
  buildCrossDepartmentUsage,
  parseHospitalReportGrid,
} from './dashboard.parser';

const SAMPLE_BAO_CAO_TOAN_VIEN: string[][] = [
  ['BÁO CÁO TỔNG HỢP XUẤT NHẬP TỒN TOÀN BỆNH VIỆN'],
  [],
  ['Từ ngày:', '01/11/2026', 'Đến ngày:', '30/11/2026'],
  [
    'TỔNG CỘNG TOÀN VIỆN',
    '',
    '',
    '',
    '',
    '100',
    '100.000',
    '10',
    '10.000',
    '5',
    '5.000',
    '2',
    '2.000',
    '10',
    '80.000',
    '3',
    '3.000',
    '9',
    '9.000',
    '93',
    '23.000',
    '102',
    '32.000',
  ],
  [
    'ID VT',
    'Tên vật tư / hóa chất',
    'Loại vật tư',
    'ĐVT',
    'Đơn giá',
    'Tồn đầu kỳ kho chính',
    'Giá trị tồn đầu kho chính',
    'Tồn đầu kỳ kho lẻ',
    'Giá trị tồn đầu kho lẻ',
    'Nhập từ công ty',
    'Giá trị nhập công ty',
    'Kho chính xuất Kho lẻ Tây Y',
    'Giá trị KC xuất Kho lẻ',
    'Xuất các Khoa phòng kho chính',
    'Giá trị xuất KP kho chính',
    'Xuất các Khoa phòng kho lẻ',
    'Giá trị xuất KP kho lẻ',
    'Tồn cuối kỳ kho lẻ',
    'Giá trị tồn cuối kho lẻ',
    'Tồn cuối kỳ kho chính',
    'Giá trị tồn cuối kho chính',
    'TỒN TOÀN VIỆN',
    'Giá trị tồn toàn viện',
  ],
  // 1) Active usage but closing stock clamped to 0 (anomaly: 0 + 1 - 0 - 2 != 0)
  [
    'FLU009',
    'Fluorocell WDF',
    'Hóa chất',
    'Hộp',
    '10.000',
    '0',
    '0',
    '0',
    '0',
    '1',
    '10.000',
    '0',
    '0',
    '2',
    '20.000',
    '0',
    '0',
    '0',
    '0',
    '0',
    '  -   ',
    '0',
    '0',
  ],
  // 2) Active with stock in both KC & KL
  [
    'DAY056',
    'Dây truyền dịch',
    'Vật tư',
    'Cái',
    '1.000',
    '20',
    '20.000',
    '10',
    '10.000',
    '0',
    '0',
    '2',
    '2.000',
    '5',
    '5.000',
    '3',
    '3.000',
    '9',
    '9.000',
    '13',
    '13.000',
    '22',
    '22.000',
  ],
  // 3) Dormant stock (closing > 0, usage = 0)
  [
    'BOT005',
    'Bộ trang phục chống dịch',
    'Vật tư',
    'Bộ',
    '10.000',
    '10',
    '100.000',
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
    '10',
    '100.000',
    '10',
    '100.000',
  ],
  // 4) Completely inactive zero-all row
  [
    'AMY004',
    'Amylase',
    'Hóa chất',
    'Hộp',
    '5.000',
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
    '0',
    '0',
    '  -   ',
    '0',
    '0',
  ],
  // Trailing blank & footer total rows that must be ignored
  ['', '', '', '', '  ', ''],
  ['TỔNG CỘNG TOÀN BỆNH VIỆN', '', '', '', '', '999', '999.999'],
];

describe('dashboard.parser', () => {
  it('parses BAO_CAO_TOAN_VIEN excluding top/bottom summary rows and computes categories, top items, buckets, and balance anomalies', () => {
    const result = parseHospitalReportGrid(SAMPLE_BAO_CAO_TOAN_VIEN);
    expect(result.status).toBe('OK');
    if (result.status !== 'OK') {
      return;
    }

    expect(result.totals).toEqual({
      periodFrom: '2026-11-01',
      periodTo: '2026-11-30',
      totalItems: 4,
      openMainVnd: 120_000,
      openRetailVnd: 10_000,
      openTotalVnd: 130_000,
      inboundVnd: 10_000,
      internalTransferVnd: 2_000,
      outboundMainVnd: 25_000,
      outboundRetailVnd: 3_000,
      totalUsageVnd: 28_000,
      closeMainVnd: 113_000,
      closeRetailVnd: 9_000,
      closeTotalVnd: 122_000,
      balanceAnomalyCount: 1,
    });

    expect(result.categories).toHaveLength(2);
    expect(result.categories[0]).toMatchObject({
      category: 'Hóa chất',
      itemCount: 2,
      activeCount: 1,
      totalUsageValueVnd: 20_000,
      closingValueVnd: 0,
      usageSharePercent: 71.4,
    });
    expect(result.categories[1]).toMatchObject({
      category: 'Vật tư',
      itemCount: 2,
      activeCount: 1,
      dormantCount: 1,
      dormantValueVnd: 100_000,
      totalUsageValueVnd: 8_000,
      closingValueVnd: 122_000,
      closingSharePercent: 100,
    });

    expect(result.topUsageItems.map((i) => i.idVt)).toEqual([
      'FLU009',
      'DAY056',
    ]);
    expect(result.topRetailUsageItems.map((i) => i.idVt)).toEqual(['DAY056']);
    expect(result.topClosingStockItems.map((i) => i.idVt)).toEqual([
      'BOT005',
      'DAY056',
    ]);

    const byKey = new Map(result.movementBuckets.map((b) => [b.key, b]));
    expect(byKey.get('ACTIVE_WITH_STOCK')?.itemCount).toBe(1);
    expect(byKey.get('ACTIVE_ZERO_STOCK')?.itemCount).toBe(1);
    expect(byKey.get('DORMANT_WITH_STOCK')?.closingValueVnd).toBe(100_000);
    expect(byKey.get('INACTIVE_ZERO_ALL')?.itemCount).toBe(1);
  });

  it('aggregates cross-department usage excluding internal Kho lẻ transfers and merging canonical department names', () => {
    const retailHistoryGrid: string[][] = [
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
        '05/11/2026',
        'KL01',
        'DAY056',
        'Dây truyền',
        'Vật tư',
        'Khoa Sản',
        '10',
        '0',
        '1.000',
        '10.000',
        'User',
        '',
        'DMC1',
        'Dây truyền',
      ],
    ];

    const mainOutboundGrid: string[][] = [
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
      // Internal transfer to Kho lẻ Tây Y -> MUST be excluded
      [
        '1',
        '05/11/2026',
        'PX01',
        'DAY056',
        'Dây truyền',
        '',
        'Kho lẻ tây y',
        'Cái',
        '10',
        '1.000',
        '10.000',
        '',
      ],
      // Direct clinical dispatch to "Sản" -> merges with "Khoa Sản"
      [
        '2',
        '05/11/2026',
        'PX02',
        'FLU009',
        'Fluorocell',
        '',
        'Sản',
        'Hộp',
        '1',
        '50.000',
        '50.000',
        '',
      ],
      [
        '3',
        '06/11/2026',
        'PX03',
        'FLU009',
        'Fluorocell',
        '',
        'Khoa Xét nghiệm',
        'Hộp',
        '2',
        '50.000',
        '100.000',
        '',
      ],
    ];

    const cross = buildCrossDepartmentUsage(retailHistoryGrid, mainOutboundGrid, {
      retailSourceStatus: 'OK',
      mainSourceStatus: 'OK',
    });

    expect(cross.totalMainUsageVnd).toBe(150_000);
    expect(cross.totalRetailUsageVnd).toBe(10_000);
    expect(cross.totalUsageVnd).toBe(160_000);
    expect(cross.departments).toEqual([
      {
        department: 'Khoa Xét nghiệm',
        mainUsageValueVnd: 100_000,
        retailUsageValueVnd: 0,
        totalUsageValueVnd: 100_000,
        transactionCount: 1,
      },
      {
        department: 'Khoa Sản',
        mainUsageValueVnd: 50_000,
        retailUsageValueVnd: 10_000,
        totalUsageValueVnd: 60_000,
        transactionCount: 2,
      },
    ]);
    expect(cross.dailyTrend).toEqual([
      {
        date: '2026-11-05',
        mainUsageValueVnd: 50_000,
        retailUsageValueVnd: 10_000,
        totalUsageValueVnd: 60_000,
      },
      {
        date: '2026-11-06',
        mainUsageValueVnd: 100_000,
        retailUsageValueVnd: 0,
        totalUsageValueVnd: 100_000,
      },
    ]);
  });
});
