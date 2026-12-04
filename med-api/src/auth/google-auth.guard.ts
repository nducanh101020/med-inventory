import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedRequest } from './authenticated-user.interface';
import { IS_PUBLIC_KEY } from './public.decorator';
import { TokenSessionService } from './token-session.service';

@Injectable()
export class GoogleAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenSessions: TokenSessionService,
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
      .getRequest<Partial<AuthenticatedRequest>>();
    const accessToken = this.extractBearerToken(request.headers?.authorization);
    if (!accessToken) {
      throw new UnauthorizedException('Missing Google Bearer access token');
    }

    const verifiedUser = await this.tokenSessions.verifyWithCache(accessToken);
    if (!verifiedUser) {
      throw new UnauthorizedException('Invalid or expired Google access token');
    }

    request.user = {
      ...verifiedUser,
      accessToken,
    };

    return true;
  }

  private extractBearerToken(authHeader?: string): string | null {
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
