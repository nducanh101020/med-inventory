export interface AuthSession {
  sessionId: string;
  accessToken: string;
  expiresAt: number;
  hasWriteScope?: boolean;
}

export type AuthFailureReason = 'expired' | null;
export type SilentRefreshHandler = () => Promise<string | null>;

const SESSION_STORAGE_KEY = 'med_ui_gis_session';

function createSessionId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function readStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      typeof parsed.accessToken !== 'string' ||
      !parsed.accessToken ||
      typeof parsed.expiresAt !== 'number'
    ) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return {
      sessionId:
        typeof parsed.sessionId === 'string' && parsed.sessionId
          ? parsed.sessionId
          : createSessionId(),
      accessToken: parsed.accessToken,
      expiresAt: parsed.expiresAt,
      hasWriteScope: Boolean(parsed.hasWriteScope),
    };
  } catch {
    return null;
  }
}

let memorySession: AuthSession | null = readStoredSession();
let authFailureReason: AuthFailureReason = null;
let silentRefreshHandler: SilentRefreshHandler | null = null;
let activeRefreshPromise: Promise<string | null> | null = null;

const sessionListeners = new Set<(session: AuthSession | null) => void>();

function writeStoredSession(session: AuthSession | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (session) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/security failures while preserving memory state.
  }
}

function emitSessionChange(): void {
  for (const listener of sessionListeners) {
    listener(memorySession);
  }
}

/** Pure snapshot reader compatible with `useSyncExternalStore`; restores from storage if empty. */
export function getAuthSession(): AuthSession | null {
  return memorySession ?? readStoredSession();
}

/** Sync React/module state cleanly from storage on initial client hydration or test setups. */
export function hydrateAuthSession(): AuthSession | null {
  if (!memorySession) {
    memorySession = readStoredSession();
  }
  return memorySession;
}

export function getAccessToken(): string | null {
  return getAuthSession()?.accessToken ?? null;
}

export function getAuthSessionId(): string | null {
  return getAuthSession()?.sessionId ?? null;
}

export function getHasWriteScope(): boolean {
  return Boolean(getAuthSession()?.hasWriteScope);
}

export function isAuthSessionExpired(session: AuthSession | null = getAuthSession()): boolean {
  if (!session) {
    return true;
  }
  return session.expiresAt <= Date.now();
}

export function getAuthFailureReason(): AuthFailureReason {
  return authFailureReason;
}

/** Persist active Google token; preserves `sessionId` across silent refreshes and scope upgrades. */
export function setAuthSession(
  accessToken: string,
  expiresInSeconds = 3600,
  options?: { hasWriteScope?: boolean },
): AuthSession {
  const existing = memorySession ?? readStoredSession();
  const session: AuthSession = {
    sessionId: existing?.sessionId ?? createSessionId(),
    accessToken,
    expiresAt: Date.now() + Math.max(expiresInSeconds, 1) * 1000,
    hasWriteScope:
      options?.hasWriteScope ?? existing?.hasWriteScope ?? false,
  };
  authFailureReason = null;
  memorySession = session;
  writeStoredSession(session);
  emitSessionChange();
  return session;
}

export function clearAuthSession(): void {
  authFailureReason = null;
  memorySession = null;
  activeRefreshPromise = null;
  writeStoredSession(null);
  emitSessionChange();
}

export function subscribeAuthSession(
  listener: (session: AuthSession | null) => void,
): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

/** Record expiry reason before clearing session so AuthGate preserves `?reason=expired`. */
export function notifyAuthExpired(): void {
  authFailureReason = 'expired';
  memorySession = null;
  activeRefreshPromise = null;
  writeStoredSession(null);
  emitSessionChange();
}

export function registerSilentRefreshHandler(
  handler: SilentRefreshHandler | null,
): void {
  silentRefreshHandler = handler;
}

/** Collapse concurrent 401/expired token refresh attempts behind a single in-flight promise. */
export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (!silentRefreshHandler) {
    return null;
  }
  if (!activeRefreshPromise) {
    activeRefreshPromise = silentRefreshHandler()
      .catch(() => null)
      .finally(() => {
        activeRefreshPromise = null;
      });
  }
  return activeRefreshPromise;
}
