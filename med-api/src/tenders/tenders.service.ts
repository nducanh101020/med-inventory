import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { TokenSessionService } from '../auth/token-session.service';
import {
  TENDERS_CONTRACTS_RANGE,
  TENDERS_ITEMS_RANGE,
} from '../settings/sheet-config.constants';
import { SheetConfigService } from '../settings/sheet-config.service';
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

export { TENDERS_CONTRACTS_RANGE, TENDERS_ITEMS_RANGE };

@Injectable()
export class TendersService {
  constructor(
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
    private readonly sheetConfig: SheetConfigService,
  ) {}

  async getTenders(
    user: AuthenticatedUser,
    refresh = false,
  ): Promise<TendersResponse> {
    const {
      spreadsheetId,
      contractsRange,
      itemsRange,
    } = (await this.sheetConfig.getSettings()).sheets.tenders;

    if (!spreadsheetId) {
      throw new ServiceUnavailableException(
        'SPREADSHEET_TENDERS_ID is not configured',
      );
    }

    const cacheKey = `tenders:${spreadsheetId}:${contractsRange}|${itemsRange}`;
    const cached = await this.sheetCache.getOrLoadForUser<
      Extract<TendersResponse, { status: 'OK' }> | null
    >(
      user.sub,
      cacheKey,
      async () => {
        const result = await this.sheetFeed.fetchSheetRanges(
          user.accessToken,
          spreadsheetId,
          [contractsRange, itemsRange],
        );

        if (result.status === 'UNAUTHENTICATED') {
          return this.tokenSessions.invalidateAndThrow(user.accessToken);
        }

        if (result.status === 'PERMISSION_DENIED') {
          return null;
        }

        const dataset = buildTendersDataset(
          result.ranges[contractsRange] ?? [],
          result.ranges[itemsRange] ?? [],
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
