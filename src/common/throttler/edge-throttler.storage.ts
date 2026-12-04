import type { ThrottlerStorage } from '@nestjs/throttler';

interface BucketEntry {
  hits: number[];
  blockedUntil: number;
}

export class EdgeThrottlerStorage implements ThrottlerStorage {
  private readonly buckets = new Map<string, BucketEntry>();

  increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<{
    totalHits: number;
    timeToExpire: number;
    isBlocked: boolean;
    timeToBlockExpire: number;
  }> {
    const now = Date.now();
    const bucketKey = `${throttlerName}:${key}`;

    if (this.buckets.size > 1000) {
      this.pruneStaleBuckets(now);
    }

    const entry = this.buckets.get(bucketKey) ?? { hits: [], blockedUntil: 0 };
    entry.hits = entry.hits.filter((expiresAt) => expiresAt > now);

    if (entry.blockedUntil > now) {
      return Promise.resolve({
        totalHits: entry.hits.length,
        timeToExpire: this.secondsUntil(entry.hits[0] ?? now + ttl, now),
        isBlocked: true,
        timeToBlockExpire: this.secondsUntil(entry.blockedUntil, now),
      });
    }

    entry.blockedUntil = 0;

    if (entry.hits.length >= limit) {
      if (blockDuration > 0) {
        entry.blockedUntil = now + blockDuration;
      }
      this.buckets.set(bucketKey, entry);

      return Promise.resolve({
        totalHits: entry.hits.length + 1,
        timeToExpire: this.secondsUntil(entry.hits[0] ?? now + ttl, now),
        isBlocked: true,
        timeToBlockExpire:
          blockDuration > 0
            ? this.secondsUntil(entry.blockedUntil, now)
            : this.secondsUntil(entry.hits[0] ?? now + ttl, now),
      });
    }

    entry.hits.push(now + ttl);
    this.buckets.set(bucketKey, entry);

    return Promise.resolve({
      totalHits: entry.hits.length,
      timeToExpire: this.secondsUntil(entry.hits[0] ?? now + ttl, now),
      isBlocked: false,
      timeToBlockExpire: 0,
    });
  }

  private secondsUntil(targetMs: number, now: number): number {
    return Math.max(0, Math.ceil((targetMs - now) / 1000));
  }

  private pruneStaleBuckets(now: number): void {
    for (const [key, entry] of this.buckets) {
      const hasLiveHit = entry.hits.some((expiresAt) => expiresAt > now);
      if (!hasLiveHit && entry.blockedUntil <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
