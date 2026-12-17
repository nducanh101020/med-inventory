'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { useSWRConfig } from 'swr';
import {
  refreshGoogleTokenSilently,
  signInWithGoogleInteractive,
} from './gis-client';
import {
  clearAuthSession,
  getAuthSessionId,
  hydrateAuthSession,
  registerSilentRefreshHandler,
  setAuthSession,
  subscribeAuthSession,
} from './token-store';

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  status: AuthStatus;
  sessionId: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const noopSubscribe = () => () => {};
const getHydratedClient = () => true;
const getHydratedServer = () => false;
const getClientSessionIdSnapshot = () => getAuthSessionId();
const getServerSessionIdSnapshot = () => null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { mutate } = useSWRConfig();

  const isHydrated = useSyncExternalStore(
    noopSubscribe,
    getHydratedClient,
    getHydratedServer,
  );
  const sessionId = useSyncExternalStore(
    subscribeAuthSession,
    getClientSessionIdSnapshot,
    getServerSessionIdSnapshot,
  );

  useEffect(() => {
    hydrateAuthSession();
    registerSilentRefreshHandler(async () => {
      const refreshed = await refreshGoogleTokenSilently();
      if (!refreshed) {
        return null;
      }
      setAuthSession(refreshed.accessToken, refreshed.expiresInSeconds);
      return refreshed.accessToken;
    });

    return () => {
      registerSilentRefreshHandler(null);
    };
  }, []);

  const signIn = useCallback(async () => {
    const result = await signInWithGoogleInteractive();
    setAuthSession(result.accessToken, result.expiresInSeconds);
  }, []);

  const signOut = useCallback(async () => {
    clearAuthSession();
    await mutate(() => true, undefined, { revalidate: false });
  }, [mutate]);

  const status: AuthStatus = !isHydrated
    ? 'checking'
    : sessionId
      ? 'authenticated'
      : 'unauthenticated';

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      sessionId,
      signIn,
      signOut,
    }),
    [status, sessionId, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
