import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  exportMultiSheetXlsx,
  exportRowsToXlsx,
  type ExcelColumn,
} from '@/lib/excel/export-xlsx';

const toFileMock = vi.fn().mockResolvedValue(undefined);
const writeXlsxMock = vi.fn(() => ({
  toFile: toFileMock,
  toBlob: vi.fn(),
}));

vi.mock('write-excel-file/browser', () => ({
  default: writeXlsxMock,
}));

interface SampleRow {
  code: string;
  qty: number | null;
  percentRatio: number | null;
}

describe('exportRowsToXlsx dynamic exporter', () => {
  beforeEach(() => {
    writeXlsxMock.mockClear();
    toFileMock.mockClear();
  });

  it('builds bold headers, explicit String/Number/Percent cells, auto-fitted widths, and triggers .toFile(fileName)', async () => {
    const columns: ExcelColumn<SampleRow>[] = [
      { header: 'Mã', kind: 'text', getValue: (row) => row.code, minWidth: 12 },
      { header: 'Số lượng trúng thầu', kind: 'integer', getValue: (row) => row.qty },
      { header: '% đã thực hiện', kind: 'percent', getValue: (row) => row.percentRatio },
    ];

    const rows: SampleRow[] = [
      { code: '0042', qty: 1524, percentRatio: 0.3815 },
      { code: 'NS26-1', qty: null, percentRatio: null },
    ];

    await exportRowsToXlsx({
      fileName: 'Test_Export.xlsx',
      sheetName: 'DanhMuc',
      columns,
      rows,
    });

    expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    const [sheetData, sheetOptions] = writeXlsxMock.mock.calls[0] as unknown as [
      unknown[][],
      { sheet: string; columns: { width: number }[] },
    ];

    expect(sheetOptions.sheet).toBe('DanhMuc');
    expect(sheetOptions.columns.map((c) => c.width)).toEqual([12, 22, 17]);
    expect(toFileMock).toHaveBeenCalledWith('Test_Export.xlsx');

    expect(sheetData[0]).toEqual([
      { value: 'Mã', fontWeight: 'bold' },
      { value: 'Số lượng trúng thầu', fontWeight: 'bold' },
      { value: '% đã thực hiện', fontWeight: 'bold' },
    ]);

    expect(sheetData[1]).toEqual([
      { type: String, value: '0042' },
      { type: Number, value: 1524, format: '#,##0' },
      { type: Number, value: 0.3815, format: '0.0%' },
    ]);

    expect(sheetData[2]).toEqual([
      { type: String, value: 'NS26-1' },
      { type: String, value: '' },
      { type: String, value: '' },
    ]);
  });

  it('exports multiple typed sheets in a single workbook via exportMultiSheetXlsx', async () => {
    interface SummaryRow {
      department: string;
      totalValue: number;
    }
    interface DetailRow {
      department: string;
      maVt: string;
    }

    await exportMultiSheetXlsx({
      fileName: 'BaoCaoThang.xlsx',
      sheets: [
        {
          sheetName: 'TongHop_KhoaPhong',
          columns: [
            { header: 'Khoa phòng', kind: 'text', getValue: (r: SummaryRow) => r.department },
            { header: 'Giá trị', kind: 'integer', getValue: (r: SummaryRow) => r.totalValue },
          ],
          rows: [{ department: 'Khoa Nội', totalValue: 500000 }],
        },
        {
          sheetName: 'ChiTiet_MaVT',
          columns: [
            { header: 'Khoa phòng', kind: 'text', getValue: (r: DetailRow) => r.department },
            { header: 'Mã VT', kind: 'text', getValue: (r: DetailRow) => r.maVt },
          ],
          rows: [{ department: 'Khoa Nội', maVt: 'URE019' }],
        },
      ],
    });

    expect(writeXlsxMock).toHaveBeenCalledTimes(1);
    const [sheetsArg] = writeXlsxMock.mock.calls[0] as unknown as [
      Array<{ sheet: string; data: unknown[][]; columns: { width: number }[] }>,
    ];
    expect(sheetsArg).toHaveLength(2);
    expect(sheetsArg[0]?.sheet).toBe('TongHop_KhoaPhong');
    expect(sheetsArg[0]?.data[1]).toEqual([
      { type: String, value: 'Khoa Nội' },
      { type: Number, value: 500000, format: '#,##0' },
    ]);
    expect(sheetsArg[1]?.sheet).toBe('ChiTiet_MaVT');
    expect(sheetsArg[1]?.data[1]).toEqual([
      { type: String, value: 'Khoa Nội' },
      { type: String, value: 'URE019' },
    ]);
    expect(toFileMock).toHaveBeenCalledWith('BaoCaoThang.xlsx');
  });
});
