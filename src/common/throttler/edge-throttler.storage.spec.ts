import { EdgeThrottlerStorage } from './edge-throttler.storage';

describe('EdgeThrottlerStorage', () => {
  it('allows hits under limit and blocks once limit is reached', async () => {
    const storage = new EdgeThrottlerStorage();

    const first = await storage.increment('127.0.0.1', 60_000, 2, 0, 'default');
    const second = await storage.increment('127.0.0.1', 60_000, 2, 0, 'default');
    const third = await storage.increment('127.0.0.1', 60_000, 2, 0, 'default');

    expect(first.isBlocked).toBe(false);
    expect(first.totalHits).toBe(1);
    expect(second.isBlocked).toBe(false);
    expect(second.totalHits).toBe(2);
    expect(third.isBlocked).toBe(true);
  });
});
