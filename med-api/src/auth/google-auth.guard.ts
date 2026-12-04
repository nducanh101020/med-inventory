import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import {
  SHEET_CACHE_PORT,
  type SheetCachePort,
} from '../sheets/sheet-cache.port';
import {
  GOOGLE_TOKEN_VERIFIER,
  type GoogleTokenVerifierPort,
} from './google-token-verifier.port';
import { IS_PUBLIC_KEY } from './public.decorator';
import { sha256Hex } from './token-hash.util';

@Injectable()
export class GoogleAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(GOOGLE_TOKEN_VERIFIER)
    private readonly tokenVerifier: GoogleTokenVerifierPort,
    @Inject(SHEET_CACHE_PORT)
    private readonly sheetCache: SheetCachePort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: unknown }>();
    const accessToken = this.extractBearerToken(request);
    if (!accessToken) {
      throw new UnauthorizedException('Missing Google Bearer access token');
    }

    const tokenHash = await sha256Hex(accessToken);
    const verifiedUser = await this.sheetCache.getOrLoadToken(tokenHash, () =>
      this.tokenVerifier.verify(accessToken),
    );
    if (!verifiedUser) {
      throw new UnauthorizedException('Invalid or expired Google access token');
    }

    request.user = {
      ...verifiedUser,
      accessToken,
    };

    return true;
  }

  private extractBearerToken(request: Request): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      return null;
    }

    const [scheme, token, ...rest] = authHeader.trim().split(/\s+/);
    if (scheme !== 'Bearer' || !token || rest.length > 0) {
      return null;
    }

    return token;
  }
}
