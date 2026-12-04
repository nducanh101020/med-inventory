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
}
