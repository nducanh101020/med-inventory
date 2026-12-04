import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../config';
import { GoogleSheetsFeedAdapter } from './google-sheets-feed.adapter';
import { NestSheetCacheAdapter } from './nest-sheet-cache.adapter';
import { SHEET_CACHE_PORT } from './sheet-cache.port';
import { SHEET_FEED_PORT } from './sheet-feed.port';

@Module({
  imports: [
    CacheModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const config = configService.getOrThrow<AppConfig>('app');
        return {
          ttl: config.cacheTtlMs,
        };
      },
    }),
  ],
  providers: [
    {
      provide: SHEET_FEED_PORT,
      useFactory: () => new GoogleSheetsFeedAdapter(),
    },
    {
      provide: SHEET_CACHE_PORT,
      useClass: NestSheetCacheAdapter,
    },
  ],
  exports: [SHEET_FEED_PORT, SHEET_CACHE_PORT, CacheModule],
})
export class SheetsModule {}
