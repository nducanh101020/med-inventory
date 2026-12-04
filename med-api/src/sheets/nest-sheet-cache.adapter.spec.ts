import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { appConfig } from '../config';
import { NestSheetCacheAdapter } from './nest-sheet-cache.adapter';

describe('NestSheetCacheAdapter', () => {
  it('isolates cached entries by userId, skips caching null, and bypasses cache when requested', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [appConfig] }),
        CacheModule.register({ ttl: 60_000 }),
      ],
      providers: [NestSheetCacheAdapter],
    }).compile();

    const adapter = moduleRef.get(NestSheetCacheAdapter);
    const aliceLoader = vi.fn().mockResolvedValue(['alice-row']);
    const bobLoader = vi.fn().mockResolvedValue(['bob-row']);

    await expect(
      adapter.getOrLoadForUser('alice', 'sheet-1:A1', aliceLoader),
    ).resolves.toEqual(['alice-row']);
    await expect(
      adapter.getOrLoadForUser('alice', 'sheet-1:A1', aliceLoader),
    ).resolves.toEqual(['alice-row']);
    await expect(
      adapter.getOrLoadForUser('bob', 'sheet-1:A1', bobLoader),
    ).resolves.toEqual(['bob-row']);

    expect(aliceLoader).toHaveBeenCalledTimes(1);
    expect(bobLoader).toHaveBeenCalledTimes(1);

    const nullLoader = vi.fn().mockResolvedValue(null);
    await expect(
      adapter.getOrLoadForUser('carol', 'sheet-1:A1', nullLoader),
    ).resolves.toBeNull();
    await expect(
      adapter.getOrLoadForUser('carol', 'sheet-1:A1', nullLoader),
    ).resolves.toBeNull();
    expect(nullLoader).toHaveBeenCalledTimes(2);

    const refreshedAliceLoader = vi.fn().mockResolvedValue(['alice-fresh']);
    await expect(
      adapter.getOrLoadForUser('alice', 'sheet-1:A1', refreshedAliceLoader, {
        bypassCache: true,
      }),
    ).resolves.toEqual(['alice-fresh']);
    expect(refreshedAliceLoader).toHaveBeenCalledTimes(1);

    await moduleRef.close();
  });
});
