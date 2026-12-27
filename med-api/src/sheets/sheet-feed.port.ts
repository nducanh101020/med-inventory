export const SHEET_FEED_PORT = Symbol('SHEET_FEED_PORT');

export type SheetFetchResult =
  | { status: 'OK'; ranges: Record<string, string[][]> }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      reason: 'FORBIDDEN' | 'NOT_FOUND';
    }
  | { status: 'UNAUTHENTICATED' };

export type SheetAccessResult =
  | { status: 'GRANTED'; spreadsheetId: string }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      reason: 'FORBIDDEN' | 'NOT_FOUND';
    }
  | { status: 'UNAUTHENTICATED' };

export type SheetAppendCellValue = string | number;

export type SheetAppendResult =
  | { status: 'OK'; updatedRows: number }
  | {
      status: 'PERMISSION_DENIED';
      spreadsheetId: string;
      reason: 'FORBIDDEN' | 'NOT_FOUND' | 'INSUFFICIENT_SCOPE';
    }
  | { status: 'UNAUTHENTICATED' };

export interface SheetFeedPort {
  fetchSheetRanges(
    accessToken: string,
    spreadsheetId: string,
    ranges: readonly string[],
  ): Promise<SheetFetchResult>;

  checkAccess(
    accessToken: string,
    spreadsheetId: string,
  ): Promise<SheetAccessResult>;

  appendValues?(
    accessToken: string,
    spreadsheetId: string,
    range: string,
    values: readonly (readonly SheetAppendCellValue[])[],
  ): Promise<SheetAppendResult>;
}
