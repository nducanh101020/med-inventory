import type { Row } from 'write-excel-file/browser';

export type ExcelColumnKind = 'text' | 'integer' | 'percent';

export interface ExcelColumn<TRow> {
  header: string;
  kind: ExcelColumnKind;
  getValue: (row: TRow, index: number) => string | number | null | undefined;
  minWidth?: number;
}

export interface ExportRowsToXlsxOptions<TRow> {
  fileName: string;
  sheetName: string;
  columns: readonly ExcelColumn<TRow>[];
  rows: readonly TRow[];
}

export interface ExcelSheetDefinition<TRow> {
  sheetName: string;
  columns: readonly ExcelColumn<TRow>[];
  rows: readonly TRow[];
}

export interface ExportMultiSheetXlsxOptions {
  fileName: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sheets: readonly ExcelSheetDefinition<any>[];
}

function buildExcelCell(
  kind: ExcelColumnKind,
  rawValue: string | number | null | undefined,
): Row[number] {
  if (rawValue === null || rawValue === undefined) {
    return { type: String, value: '' };
  }

  if (kind === 'text') {
    return { type: String, value: String(rawValue) };
  }

  const numericValue =
    typeof rawValue === 'number' ? rawValue : Number(rawValue);
  if (!Number.isFinite(numericValue)) {
    return { type: String, value: '' };
  }

  if (kind === 'percent') {
    return { type: Number, value: numericValue, format: '0.0%' };
  }

  return { type: Number, value: numericValue, format: '#,##0' };
}

function estimateColumnWidth(
  header: string,
  values: (string | number | null | undefined)[],
  minWidth = 10,
): number {
  let longest = header.length;
  for (const val of values) {
    if (val === null || val === undefined) continue;
    const len = String(val).length;
    if (len > longest) {
      longest = len;
    }
  }
  return Math.min(48, Math.max(minWidth, longest + 3));
}

export function buildExportDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function buildSheetPayload<TRow>(
  columns: readonly ExcelColumn<TRow>[],
  rows: readonly TRow[],
): { data: Row[]; columns: { width: number }[] } {
  const headerRow: Row = columns.map((col) => ({
    value: col.header,
    fontWeight: 'bold',
  }));

  const extractedByCol: (string | number | null | undefined)[][] = columns.map(
    () => [],
  );

  const bodyRows: Row[] = rows.map((row, rowIndex) =>
    columns.map((col, colIndex) => {
      const value = col.getValue(row, rowIndex);
      extractedByCol[colIndex].push(value);
      return buildExcelCell(col.kind, value);
    }),
  );

  const sheetColumns = columns.map((col, colIndex) => ({
    width: estimateColumnWidth(
      col.header,
      extractedByCol[colIndex],
      col.minWidth,
    ),
  }));

  return {
    data: [headerRow, ...bodyRows],
    columns: sheetColumns,
  };
}

/** Dynamically load `write-excel-file/browser` on demand and export rows with strict column types. */
export async function exportRowsToXlsx<TRow>({
  fileName,
  sheetName,
  columns,
  rows,
}: ExportRowsToXlsxOptions<TRow>): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const { data, columns: sheetColumns } = buildSheetPayload(columns, rows);

  await writeXlsxFile(data, {
    sheet: sheetName,
    columns: sheetColumns,
  }).toFile(fileName);
}

/** Export multiple typed sheets into a single `.xlsx` workbook. */
export async function exportMultiSheetXlsx({
  fileName,
  sheets,
}: ExportMultiSheetXlsxOptions): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');

  const workbookSheets = sheets.map((sheet) => {
    const { data, columns } = buildSheetPayload(sheet.columns, sheet.rows);
    return {
      sheet: sheet.sheetName,
      data,
      columns,
    };
  });

  await writeXlsxFile(workbookSheets).toFile(fileName);
}
