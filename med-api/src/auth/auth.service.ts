import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../config';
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
  ) {}

  async getMe(
    user: AuthenticatedUser,
    refresh = false,
  ): Promise<AuthMeResponse> {
    const config = this.configService.getOrThrow<AppConfig>('app');

    const permissions = await this.sheetCache.getOrLoadForUser(
      user.sub,
      'auth:permissions',
      async () => {
        const [tenders, retailWarehouse, mainWarehouse] = await Promise.all([
          this.probeSpreadsheet(
            user.accessToken,
            config.spreadsheets.tendersId,
          ),
          this.probeSpreadsheet(user.accessToken, config.spreadsheets.retailId),
          this.probeSpreadsheet(user.accessToken, config.spreadsheets.mainId),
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
      await this.tokenSessions.invalidate(accessToken);
      throw new UnauthorizedException('Google access token expired or revoked');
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
