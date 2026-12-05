import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@/lib/api/api-client';
import { ApiError } from '@/lib/api/api-error';
import {
  clearAuthSession,
  getAccessToken,
  getAuthFailureReason,
  getAuthSessionId,
  hydrateAuthSession,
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
        sessionId: 'restored-session-1',
        accessToken: 'stored-token-123',
        expiresAt: Date.now() + 300_000,
      }),
    );
    hydrateAuthSession();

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

  it('proactively refreshes an expired 60-minute token while keeping sessionId stable', async () => {
    window.sessionStorage.setItem(
      'med_ui_gis_session',
      JSON.stringify({
        sessionId: 'sess-expired-60m',
        accessToken: 'old-60m-token',
        expiresAt: Date.now() - 1000,
      }),
    );
    hydrateAuthSession();

    let refreshCount = 0;
    registerSilentRefreshHandler(async () => {
      refreshCount += 1;
      setAuthSession('renewed-token', 3600);
      return 'renewed-token';
    });

    const fetchSpy = vi.fn<typeof fetch>(async (_input, init) => {
      return new Response(
        JSON.stringify({ auth: new Headers(init?.headers).get('Authorization') }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    globalThis.fetch = fetchSpy;

    const result = await apiRequest<{ auth: string }>('/auth/me');

    expect(refreshCount).toBe(1);
    expect(result.auth).toBe('Bearer renewed-token');
    expect(getAuthSessionId()).toBe('sess-expired-60m');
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

  it('stops after one retry when retried request still returns 401 and records expired failure', async () => {
    setAuthSession('expired-token', 3600);

    let refreshCount = 0;
    registerSilentRefreshHandler(async () => {
      refreshCount += 1;
      setAuthSession('still-rejected-token', 3600);
      return 'still-rejected-token';
    });

    const fetchSpy = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }),
    );
    globalThis.fetch = fetchSpy;

    let capturedError: unknown;
    try {
      await apiRequest('/auth/me');
    } catch (error) {
      capturedError = error;
    }

    expect(refreshCount).toBe(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(capturedError).toBeInstanceOf(ApiError);
    expect((capturedError as ApiError).code).toBe('UNAUTHENTICATED');
    expect(getAccessToken()).toBeNull();
    expect(getAuthFailureReason()).toBe('expired');
    expect(window.sessionStorage.getItem('med_ui_gis_session')).toBeNull();
  });
});
