import { Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../config';
import { SheetConfigService } from '../settings/sheet-config.service';
import {
  SHEET_CACHE_PORT,
  type SheetCachePort,
} from '../sheets/sheet-cache.port';
import {
  SHEET_FEED_PORT,
  type SheetAccessResult,
  type SheetFeedPort,
} from '../sheets/sheet-feed.port';
import type { AuthenticatedUser } from './authenticated-user.interface';
import { TokenSessionService } from './token-session.service';

export type ScreenPermission =
  | { status: 'granted'; spreadsheetId: string }
  | {
      status: 'denied';
      spreadsheetId: string;
      reason: 'FORBIDDEN' | 'NOT_FOUND' | 'NOT_CONFIGURED';
    };

export interface AuthMeResponse {
  user: {
    sub: string;
    email: string;
    name?: string;
  };
  permissions: {
    tenders: ScreenPermission;
    retailWarehouse: ScreenPermission;
    mainWarehouse: ScreenPermission;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
    @Optional()
    @Inject(SheetConfigService)
    private readonly sheetConfig?: SheetConfigService,
  ) {}

  async getMe(
    user: AuthenticatedUser,
    refresh = false,
  ): Promise<AuthMeResponse> {
    const resolvedSettings = this.sheetConfig
      ? await this.sheetConfig.getSettings()
      : null;
    const fallbackSpreadsheets =
      this.configService.getOrThrow<AppConfig>('app').spreadsheets;

    const tendersId =
      resolvedSettings?.sheets.tenders.spreadsheetId ??
      fallbackSpreadsheets.tendersId;
    const retailId =
      resolvedSettings?.sheets.retailWarehouse.spreadsheetId ??
      fallbackSpreadsheets.retailId;
    const mainId =
      resolvedSettings?.sheets.mainWarehouse.spreadsheetId ??
      fallbackSpreadsheets.mainId;

    const permissions = await this.sheetCache.getOrLoadForUser(
      user.sub,
      `auth:permissions:${tendersId}:${retailId}:${mainId}`,
      async () => {
        const [tenders, retailWarehouse, mainWarehouse] = await Promise.all([
          this.probeSpreadsheet(user.accessToken, tendersId),
          this.probeSpreadsheet(user.accessToken, retailId),
          this.probeSpreadsheet(user.accessToken, mainId),
        ]);
        return { tenders, retailWarehouse, mainWarehouse };
      },
      { bypassCache: refresh },
    );

    return {
      user: {
        sub: user.sub,
        email: user.email,
        ...(user.name ? { name: user.name } : {}),
      },
      permissions,
    };
  }

  private async probeSpreadsheet(
    accessToken: string,
    spreadsheetId: string,
  ): Promise<ScreenPermission> {
    if (!spreadsheetId) {
      return {
        status: 'denied',
        spreadsheetId: '',
        reason: 'NOT_CONFIGURED',
      };
    }

    const result: SheetAccessResult = await this.sheetFeed.checkAccess(
      accessToken,
      spreadsheetId,
    );

    if (result.status === 'UNAUTHENTICATED') {
      return this.tokenSessions.invalidateAndThrow(accessToken);
    }

    if (result.status === 'PERMISSION_DENIED') {
      return {
        status: 'denied',
        spreadsheetId: result.spreadsheetId,
        reason: result.reason,
      };
    }

    return {
      status: 'granted',
      spreadsheetId: result.spreadsheetId,
    };
  }
}
