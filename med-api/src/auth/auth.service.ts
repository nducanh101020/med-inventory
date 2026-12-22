import { Inject, Injectable } from '@nestjs/common';
import { SheetConfigService } from '../settings/sheet-config.service';
import type { TenderSourceFormatPreset } from '../settings/sheet-config.types';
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

export interface AuthTenderSourcePermission {
  id: string;
  name: string;
  formatPreset: TenderSourceFormatPreset;
  spreadsheetId: string;
  pinnedToSidebar: boolean;
  permission: ScreenPermission;
}

export interface AuthMeResponse {
  user: {
    sub: string;
    email: string;
    name?: string;
  };
  permissions: {
    tenders: ScreenPermission;
    chemicalTenders: ScreenPermission;
    retailWarehouse: ScreenPermission;
    mainWarehouse: ScreenPermission;
  };
  tenderSources: AuthTenderSourcePermission[];
}

interface CachedPermissionProbe {
  permissions: AuthMeResponse['permissions'];
  tenderSourcePermissions: Record<string, ScreenPermission>;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(SHEET_FEED_PORT)
    private readonly sheetFeed: SheetFeedPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
    private readonly tokenSessions: TokenSessionService,
    private readonly sheetConfig: SheetConfigService,
  ) {}

  async getMe(
    user: AuthenticatedUser,
    refresh = false,
  ): Promise<AuthMeResponse> {
    const resolvedSettings = await this.sheetConfig.getSettings();
    const tendersId = resolvedSettings.sheets.tenders.spreadsheetId;
    const chemicalTendersId =
      resolvedSettings.sheets.chemicalTenders.spreadsheetId;
    const retailId = resolvedSettings.sheets.retailWarehouse.spreadsheetId;
    const mainId = resolvedSettings.sheets.mainWarehouse.spreadsheetId;
    const customSources = resolvedSettings.sheets.tenderSources;
    const tenderSourcesCacheSegment = customSources
      .map((source) => `${source.id}=${source.spreadsheetId}`)
      .join(',');

    const cachedProbe =
      await this.sheetCache.getOrLoadForUser<CachedPermissionProbe>(
        user.sub,
        `auth:permissions:${tendersId}:${chemicalTendersId}:${retailId}:${mainId}:${tenderSourcesCacheSegment}`,
        async () => {
          const [
            tenders,
            chemicalTenders,
            retailWarehouse,
            mainWarehouse,
            ...customPermissions
          ] = await Promise.all([
            this.probeSpreadsheet(user.accessToken, tendersId),
            this.probeSpreadsheet(user.accessToken, chemicalTendersId),
            this.probeSpreadsheet(user.accessToken, retailId),
            this.probeSpreadsheet(user.accessToken, mainId),
            ...customSources.map((source) =>
              this.probeSpreadsheet(user.accessToken, source.spreadsheetId),
            ),
          ]);

          const tenderSourcePermissions: Record<string, ScreenPermission> = {};
          customSources.forEach((source, index) => {
            tenderSourcePermissions[source.id] = customPermissions[index];
          });

          return {
            permissions: {
              tenders,
              chemicalTenders,
              retailWarehouse,
              mainWarehouse,
            },
            tenderSourcePermissions,
          };
        },
        { bypassCache: refresh },
      );

    return {
      user: {
        sub: user.sub,
        email: user.email,
        ...(user.name ? { name: user.name } : {}),
      },
      permissions: cachedProbe.permissions,
      tenderSources: customSources.map((source) => ({
        id: source.id,
        name: source.name,
        formatPreset: source.formatPreset,
        spreadsheetId: source.spreadsheetId,
        pinnedToSidebar: source.pinnedToSidebar,
        permission: cachedProbe.tenderSourcePermissions[source.id] ?? {
          status: 'denied',
          spreadsheetId: source.spreadsheetId,
          reason: 'NOT_CONFIGURED',
        },
      })),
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
