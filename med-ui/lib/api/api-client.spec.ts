import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@/lib/api/api-client';
import { ApiError } from '@/lib/api/api-error';
import {
  clearAuthSession,
  getAccessToken,
  onAuthExpired,
  registerSilentRefreshHandler,
  setAuthSession,
} from '@/lib/auth/token-store';

describe('apiClient interceptor & single-flight token store', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api/v1');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'client-id.apps.googleusercontent.com');
    clearAuthSession();
    registerSilentRefreshHandler(null);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
    registerSilentRefreshHandler(null);
    vi.unstubAllEnvs();
  });

  it('throws UNAUTHENTICATED before hitting network when no token is present', async () => {
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    await expect(apiRequest('/auth/me')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'UNAUTHENTICATED',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('restores token from sessionStorage, attaches Bearer header, and passes through PERMISSION_DENIED HTTP 200 payloads', async () => {
    window.sessionStorage.setItem(
      'med_ui_gis_session',
      JSON.stringify({
        accessToken: 'stored-token-123',
        expiresAt: Date.now() + 300_000,
      }),
    );

    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'PERMISSION_DENIED',
          spreadsheetId: 'sheet-main',
          screen: 'main-warehouse',
          message: 'No Viewer permission',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const payload = await apiRequest<{ status: string; screen: string }>(
      '/main-warehouse',
      { query: { refresh: true, empty: undefined } },
    );

    expect(payload).toEqual({
      status: 'PERMISSION_DENIED',
      spreadsheetId: 'sheet-main',
      screen: 'main-warehouse',
      message: 'No Viewer permission',
    });

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.example.test/api/v1/main-warehouse?refresh=true');
    expect(new Headers(init.headers).get('Authorization')).toBe(
      'Bearer stored-token-123',
    );
  });

  it('collapses concurrent 401 responses into a single silent refresh and replays requests once', async () => {
    setAuthSession('expired-token', 3600);

    let refreshCallCount = 0;
    registerSilentRefreshHandler(async () => {
      refreshCallCount += 1;
      await Promise.resolve();
      setAuthSession('fresh-token', 3600);
      return 'fresh-token';
    });

    const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const authHeader = new Headers(init?.headers).get('Authorization');
      if (authHeader === 'Bearer expired-token') {
        return new Response(JSON.stringify({ message: 'Expired' }), { status: 401 });
      }
      return new Response(JSON.stringify({ okFor: String(input), token: authHeader }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const [first, second, third] = await Promise.all([
      apiRequest<{ okFor: string; token: string }>('/auth/me'),
      apiRequest<{ okFor: string; token: string }>('/tenders'),
      apiRequest<{ okFor: string; token: string }>('/main-warehouse'),
    ]);

    expect(refreshCallCount).toBe(1);
    expect(first.token).toBe('Bearer fresh-token');
    expect(second.token).toBe('Bearer fresh-token');
    expect(third.token).toBe('Bearer fresh-token');
    expect(getAccessToken()).toBe('fresh-token');
  });

  it('clears session and notifies expiry listeners when 401 retry fails or silent refresh returns null', async () => {
    setAuthSession('dead-token', 3600);
    registerSilentRefreshHandler(async () => null);

    const expiredListener = vi.fn();
    const unsubscribe = onAuthExpired(expiredListener);

    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }),
      ) as unknown as typeof fetch;

    let capturedError: unknown;
    try {
      await apiRequest('/auth/me');
    } catch (error) {
      capturedError = error;
    } finally {
      unsubscribe();
    }

    expect(capturedError).toBeInstanceOf(ApiError);
    expect((capturedError as ApiError).code).toBe('UNAUTHENTICATED');
    expect(getAccessToken()).toBeNull();
    expect(window.sessionStorage.getItem('med_ui_gis_session')).toBeNull();
    expect(expiredListener).toHaveBeenCalledTimes(1);
  });
});
