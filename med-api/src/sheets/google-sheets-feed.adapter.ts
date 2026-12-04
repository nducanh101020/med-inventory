import {
  BadGatewayException,
  Inject,
  Injectable,
  Optional,
} from '@nestjs/common';
import type {
  SheetAccessResult,
  SheetFeedPort,
  SheetFetchResult,
} from './sheet-feed.port';

export const SHEETS_FETCH = Symbol('SHEETS_FETCH');

interface BatchGetResponse {
  valueRanges?: Array<{
    range?: string;
    values?: string[][];
  }>;
}

@Injectable()
export class GoogleSheetsFeedAdapter implements SheetFeedPort {
  private readonly fetchFn: typeof fetch;

  constructor(@Optional() @Inject(SHEETS_FETCH) fetchFn?: typeof fetch) {
    this.fetchFn = fetchFn ?? globalThis.fetch;
  }

  async fetchSheetRanges(
    accessToken: string,
    spreadsheetId: string,
    ranges: readonly string[],
  ): Promise<SheetFetchResult> {
    const params = new URLSearchParams();
    for (const range of ranges) {
      params.append('ranges', range);
    }

    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId,
    )}/values:batchGet?${params.toString()}`;

    const response = await this.fetchFn(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const authOrPermError = this.mapErrorStatus(response.status, spreadsheetId);
    if (authOrPermError) {
      return authOrPermError;
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `Google Sheets batchGet failed with status ${response.status}`,
      );
    }

    const body = (await response.json()) as BatchGetResponse;
    const mappedRanges: Record<string, string[][]> = {};
    const valueRanges = body.valueRanges ?? [];

    for (let i = 0; i < ranges.length; i += 1) {
      const requestedRange = ranges[i];
      const matched = valueRanges[i];
      mappedRanges[requestedRange] = matched?.values ?? [];
    }

    return { status: 'OK', ranges: mappedRanges };
  }

  async checkAccess(
    accessToken: string,
    spreadsheetId: string,
  ): Promise<SheetAccessResult> {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId,
    )}?fields=spreadsheetId`;

    const response = await this.fetchFn(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const authOrPermError = this.mapErrorStatus(response.status, spreadsheetId);
    if (authOrPermError) {
      return authOrPermError;
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `Google Sheets metadata probe failed with status ${response.status}`,
      );
    }

    return { status: 'GRANTED', spreadsheetId };
  }

  private mapErrorStatus(
    status: number,
    spreadsheetId: string,
  ):
    | { status: 'UNAUTHENTICATED' }
    | {
        status: 'PERMISSION_DENIED';
        spreadsheetId: string;
        reason: 'FORBIDDEN' | 'NOT_FOUND';
      }
    | null {
    if (status === 401) {
      return { status: 'UNAUTHENTICATED' };
    }
    if (status === 403) {
      return {
        status: 'PERMISSION_DENIED',
        spreadsheetId,
        reason: 'FORBIDDEN',
      };
    }
    if (status === 404) {
      return {
        status: 'PERMISSION_DENIED',
        spreadsheetId,
        reason: 'NOT_FOUND',
      };
    }
    return null;
  }
}
