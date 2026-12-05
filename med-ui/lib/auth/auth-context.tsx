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
  revokeGoogleToken,
  signInWithGoogleInteractive,
} from './gis-client';
import {
  clearAuthSession,
  getAccessToken,
  registerSilentRefreshHandler,
  setAuthSession,
  subscribeAuthSession,
} from './token-store';

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  status: AuthStatus;
  accessToken: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const noopSubscribe = () => () => {};
const getHydratedClient = () => true;
const getHydratedServer = () => false;
const getClientTokenSnapshot = () => getAccessToken();
const getServerTokenSnapshot = () => null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { mutate } = useSWRConfig();

  const isHydrated = useSyncExternalStore(
    noopSubscribe,
    getHydratedClient,
    getHydratedServer,
  );
  const accessToken = useSyncExternalStore(
    subscribeAuthSession,
    getClientTokenSnapshot,
    getServerTokenSnapshot,
  );

  useEffect(() => {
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
    const currentToken = getAccessToken();
    clearAuthSession();
    if (currentToken) {
      revokeGoogleToken(currentToken);
    }
    await mutate(() => true, undefined, { revalidate: false });
  }, [mutate]);

  const status: AuthStatus = !isHydrated
    ? 'checking'
    : accessToken
      ? 'authenticated'
      : 'unauthenticated';

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      accessToken,
      signIn,
      signOut,
    }),
    [status, accessToken, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
