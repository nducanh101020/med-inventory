import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Cache } from 'cache-manager';
import type { AppConfig } from '../config';
import {
  GOOGLE_TOKEN_VERIFIER,
  type GoogleTokenVerifierPort,
  type VerifiedGoogleUser,
} from './google-token-verifier.port';
import { sha256Hex } from './token-hash.util';

@Injectable()
export class TokenSessionService {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    @Inject(GOOGLE_TOKEN_VERIFIER)
    private readonly tokenVerifier: GoogleTokenVerifierPort,
    private readonly configService: ConfigService,
  ) {}

  async verifyWithCache(
    accessToken: string,
  ): Promise<VerifiedGoogleUser | null> {
    const tokenKey = `token:${await sha256Hex(accessToken)}`;
    const cached = await this.cache.get<VerifiedGoogleUser>(tokenKey);
    if (cached !== undefined) {
      return cached;
    }

    const verified = await this.tokenVerifier.verify(accessToken);
    if (!verified) {
      return null;
    }

    const ttlMs =
      this.configService.getOrThrow<AppConfig>('app').tokenCacheTtlMs;
    await this.cache.set(tokenKey, verified, ttlMs);
    return verified;
  }

  async invalidate(accessToken: string): Promise<void> {
    const tokenKey = `token:${await sha256Hex(accessToken)}`;
    await this.cache.del(tokenKey);
  }

  async invalidateAndThrow(accessToken: string): Promise<never> {
    await this.invalidate(accessToken);
    throw new UnauthorizedException('Google access token expired or revoked');
  }
}
