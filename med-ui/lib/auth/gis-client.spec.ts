import { createElement, type ReactNode } from 'react';
import { renderHook, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SWRConfig } from 'swr';
import {
  GOOGLE_REQUIRED_SCOPES,
  GOOGLE_WRITE_SCOPE,
  requestGoogleWriteScope,
  signInWithGoogleInteractive,
} from './gis-client';
import { AuthProvider, useAuth } from './auth-context';
import {
  clearAuthSession,
  getAuthSession,
  setAuthSession,
} from './token-store';

describe('incremental Google Sheets write scope', () => {
  beforeEach(() => {
    clearAuthSession();
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.example.com';
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'test-client-id';
  });

  it('keeps login scopes readonly and requests incremental write scope on demand without changing sessionId', async () => {
    const grantedScopes = new Set<string>([
      'https://www.googleapis.com/auth/spreadsheets.readonly',
      'openid',
      'email',
      'profile',
    ]);

    const initTokenClient = vi.fn((config: {
      scope: string;
      include_granted_scopes?: boolean;
      callback: (res: { access_token?: string; expires_in?: number }) => void;
    }) => ({
      requestAccessToken: () => {
        const requested = config.scope.split(/\s+/);
        for (const s of requested) {
          grantedScopes.add(s);
        }
        config.callback({
          access_token: requested.includes(GOOGLE_WRITE_SCOPE)
            ? 'token-with-write'
            : 'token-readonly',
          expires_in: 3600,
        });
      },
    }));

    const hasGrantedAllScopes = vi.fn(
      (_res: unknown, first: string, ...rest: string[]) =>
        [first, ...rest].every((s) => grantedScopes.has(s)),
    );

    Object.assign(window, {
      google: {
        accounts: {
          oauth2: { initTokenClient, hasGrantedAllScopes },
        },
      },
    });

    expect(GOOGLE_REQUIRED_SCOPES).not.toContain(GOOGLE_WRITE_SCOPE);

    const loginResult = await signInWithGoogleInteractive();
    expect(loginResult.accessToken).toBe('token-readonly');
    expect(loginResult.hasWriteScope).toBe(false);

    const initialSession = setAuthSession(
      loginResult.accessToken,
      loginResult.expiresInSeconds,
      { hasWriteScope: loginResult.hasWriteScope },
    );
    const initialSessionId = initialSession.sessionId;

    const writeResult = await requestGoogleWriteScope();
    expect(writeResult.accessToken).toBe('token-with-write');
    expect(writeResult.hasWriteScope).toBe(true);
    expect(initTokenClient).toHaveBeenLastCalledWith(
      expect.objectContaining({
        scope: expect.stringContaining(GOOGLE_WRITE_SCOPE),
        include_granted_scopes: true,
      }),
    );

    // Ensure AuthProvider.ensureWriteScope preserves sessionId when upgrading
    clearAuthSession();
    grantedScopes.delete(GOOGLE_WRITE_SCOPE);
    const readonlySession = setAuthSession('token-readonly', 3600, {
      hasWriteScope: false,
    });

    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(
        SWRConfig,
        { value: { provider: () => new Map() } },
        createElement(AuthProvider, null, children),
      );
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.sessionId).toBe(readonlySession.sessionId);
    expect(result.current.hasWriteScope).toBe(false);

    let upgraded = false;
    await act(async () => {
      upgraded = await result.current.ensureWriteScope();
    });

    expect(upgraded).toBe(true);
    expect(result.current.hasWriteScope).toBe(true);
    expect(result.current.sessionId).toBe(readonlySession.sessionId);
    expect(getAuthSession()?.accessToken).toBe('token-with-write');
    expect(initialSessionId).toBeTruthy();
  });
});
