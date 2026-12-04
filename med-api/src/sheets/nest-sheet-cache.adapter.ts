import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Cache } from 'cache-manager';
import type { AppConfig } from '../config';
import type { CacheLoadOptions, SheetCachePort } from './sheet-cache.port';

@Injectable()
export class NestSheetCacheAdapter implements SheetCachePort {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    private readonly configService: ConfigService,
  ) {}

  async getOrLoadForUser<T>(
    userId: string,
    key: string,
    loader: () => Promise<T>,
    options?: CacheLoadOptions,
  ): Promise<T> {
    const namespacedKey = `user:${userId}:${key}`;
    if (!options?.bypassCache) {
      const cached = await this.cache.get<T>(namespacedKey);
      if (cached !== undefined) {
        return cached;
      }
    }

    const fresh = await loader();
    const ttlMs =
      options?.ttlMs ??
      this.configService.getOrThrow<AppConfig>('app').cacheTtlMs;
    await this.cache.set(namespacedKey, fresh, ttlMs);
    return fresh;
  }

  async getOrLoadToken<T>(
    tokenHash: string,
    loader: () => Promise<T | null>,
    ttlMs?: number,
  ): Promise<T | null> {
    const tokenKey = `token:${tokenHash}`;
    const cached = await this.cache.get<T>(tokenKey);
    if (cached !== undefined) {
      return cached;
    }

    const verified = await loader();
    if (verified === null) {
      return null;
    }

    const effectiveTtl =
      ttlMs ?? this.configService.getOrThrow<AppConfig>('app').tokenCacheTtlMs;
    await this.cache.set(tokenKey, verified, effectiveTtl);
    return verified;
  }

  async invalidateToken(tokenHash: string): Promise<void> {
    await this.cache.del(`token:${tokenHash}`);
  }
}
