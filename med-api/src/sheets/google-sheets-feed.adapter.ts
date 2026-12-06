import { BadGatewayException, Injectable } from '@nestjs/common';
import type {
  SheetAccessResult,
  SheetFeedPort,
  SheetFetchResult,
} from './sheet-feed.port';

interface BatchGetResponse {
  valueRanges?: Array<{
    range?: string;
    values?: string[][];
  }>;
}

@Injectable()
export class GoogleSheetsFeedAdapter implements SheetFeedPort {
  constructor(
    private readonly fetchFn: typeof fetch = (...args) =>
      globalThis.fetch(...args),
  ) {}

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

    const response = await this.performFetch(url, accessToken, 'batchGet');

    const authOrPermError = this.mapErrorStatus(response.status, spreadsheetId);
    if (authOrPermError) {
      return authOrPermError;
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `Google Sheets batchGet failed with status ${response.status}`,
      );
    }

    const body = await this.parseJson<BatchGetResponse>(response, 'batchGet');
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

    const response = await this.performFetch(
      url,
      accessToken,
      'metadata probe',
    );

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

  private async performFetch(
    url: string,
    accessToken: string,
    operation: string,
  ): Promise<Response> {
    const doFetch = this.fetchFn;
    try {
      return await doFetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    } catch (error) {
      throw new BadGatewayException(
        `Google Sheets ${operation} network request failed`,
        { cause: error },
      );
    }
  }

  private async parseJson<T>(response: Response, operation: string): Promise<T> {
    try {
      return (await response.json()) as T;
    } catch (error) {
      throw new BadGatewayException(
        `Google Sheets ${operation} returned invalid JSON`,
        { cause: error },
      );
    }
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
