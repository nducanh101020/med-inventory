import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { TokenSessionService } from '../auth/token-session.service';
import type { AppConfig } from '../config';
import {
  SHEET_CACHE_PORT,
  type SheetCachePort,
} from '../sheets/sheet-cache.port';
import {
  SHEET_FEED_PORT,
  type SheetFeedPort,
} from '../sheets/sheet-feed.port';
import { buildTendersDataset } from './tenders.parser';
import type { TendersResponse } from './tenders.types';

export const TENDERS_CONTRACTS_RANGE = 'Thông tin gói thầu!A1:S';
export const TENDERS_ITEMS_RANGE = 'Ban nhap thong tin VTTH!A1:N';

@Injectable()
export class TendersService {
  constructor(
    private readonly configService: ConfigService,
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
  ) {}

  async getTenders(
    user: AuthenticatedUser,
    refresh = false,
  ): Promise<TendersResponse> {
    const spreadsheetId =
      this.configService.getOrThrow<AppConfig>('app').spreadsheets.tendersId;

    if (!spreadsheetId) {
      throw new ServiceUnavailableException(
        'SPREADSHEET_TENDERS_ID is not configured',
      );
    }

    const cacheKey = `tenders:${spreadsheetId}:${TENDERS_CONTRACTS_RANGE}|${TENDERS_ITEMS_RANGE}`;
    const cached = await this.sheetCache.getOrLoadForUser<
      Extract<TendersResponse, { status: 'OK' }> | null
    >(
      user.sub,
      cacheKey,
      async () => {
        const result = await this.sheetFeed.fetchSheetRanges(
          user.accessToken,
          spreadsheetId,
          [TENDERS_CONTRACTS_RANGE, TENDERS_ITEMS_RANGE],
        );

        if (result.status === 'UNAUTHENTICATED') {
          return this.tokenSessions.invalidateAndThrow(user.accessToken);
        }

        if (result.status === 'PERMISSION_DENIED') {
          return null;
        }

        const dataset = buildTendersDataset(
          result.ranges[TENDERS_CONTRACTS_RANGE] ?? [],
          result.ranges[TENDERS_ITEMS_RANGE] ?? [],
        );

        return {
          status: 'OK',
          ...dataset,
          meta: {
            spreadsheetId,
            cachedAt: new Date().toISOString(),
          },
        };
      },
      { bypassCache: refresh },
    );

    if (cached === null) {
      return {
        status: 'PERMISSION_DENIED',
        spreadsheetId,
        screen: 'tenders',
        message: 'Bạn chưa được cấp quyền xem Google Sheet Thầu & Tiếp Liệu.',
      };
    }

    return cached;
  }
}
