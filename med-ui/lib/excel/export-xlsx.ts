import type { Row } from 'write-excel-file/browser';

export type ExcelColumnKind = 'text' | 'integer' | 'decimal' | 'percent';

export interface ExcelColumn<TRow> {
  header: string;
  kind: ExcelColumnKind;
  getValue: (row: TRow, index: number) => string | number | null | undefined;
  minWidth?: number;
  maxWidth?: number;
}

export interface ExportRowsToXlsxOptions<TRow> {
  fileName: string;
  sheetName: string;
  columns: readonly ExcelColumn<TRow>[];
  rows: readonly TRow[];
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

  if (kind === 'decimal') {
    return { type: Number, value: numericValue, format: '#,##0.##' };
  }

  return { type: Number, value: numericValue, format: '#,##0' };
}

function estimateColumnWidth(
  header: string,
  values: (string | number | null | undefined)[],
  minWidth = 10,
  maxWidth = 48,
): number {
  let longest = header.length;
  for (const val of values) {
    if (val === null || val === undefined) continue;
    const len = String(val).length;
    if (len > longest) {
      longest = len;
    }
  }
  return Math.min(maxWidth, Math.max(minWidth, longest + 3));
}

/** Dynamically load `write-excel-file/browser` on demand and export rows with strict column types. */
export async function exportRowsToXlsx<TRow>({
  fileName,
  sheetName,
  columns,
  rows,
}: ExportRowsToXlsxOptions<TRow>): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');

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
      col.maxWidth,
    ),
  }));

  await writeXlsxFile([headerRow, ...bodyRows], {
    sheet: sheetName,
    columns: sheetColumns,
  }).toFile(fileName);
}
