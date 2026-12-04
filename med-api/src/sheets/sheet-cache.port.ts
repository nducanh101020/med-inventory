export const SHEET_CACHE_PORT = Symbol('SHEET_CACHE_PORT');

export interface CacheLoadOptions {
  bypassCache?: boolean;
  ttlMs?: number;
}

export interface SheetCachePort {
  getOrLoadForUser<T>(
    userId: string,
    key: string,
    loader: () => Promise<T>,
    options?: CacheLoadOptions,
  ): Promise<T>;

  getOrLoadToken<T>(
    tokenHash: string,
    loader: () => Promise<T | null>,
    ttlMs?: number,
  ): Promise<T | null>;

  invalidateToken(tokenHash: string): Promise<void>;
}
