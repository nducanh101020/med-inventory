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
    if (fresh !== null && fresh !== undefined) {
      const ttlMs =
        options?.ttlMs ??
        this.configService.getOrThrow<AppConfig>('app').cacheTtlMs;
      await this.cache.set(namespacedKey, fresh, ttlMs);
    }
    return fresh;
  }
}
