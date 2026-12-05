export interface AuthSession {
  accessToken: string;
  expiresAt: number;
}

export type SilentRefreshHandler = () => Promise<string | null>;

const SESSION_STORAGE_KEY = 'med_ui_gis_session';

let memorySession: AuthSession | null = null;
let silentRefreshHandler: SilentRefreshHandler | null = null;
let activeRefreshPromise: Promise<string | null> | null = null;

const sessionListeners = new Set<(session: AuthSession | null) => void>();
const expiredListeners = new Set<() => void>();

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
      typeof parsed.expiresAt !== 'number' ||
      parsed.expiresAt <= Date.now()
    ) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return {
      accessToken: parsed.accessToken,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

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

/** Retrieve active auth session from memory or lazily hydrate from sessionStorage on the client. */
export function getAuthSession(): AuthSession | null {
  if (memorySession && memorySession.expiresAt > Date.now()) {
    return memorySession;
  }
  if (memorySession && memorySession.expiresAt <= Date.now()) {
    memorySession = null;
    writeStoredSession(null);
  }
  const restored = readStoredSession();
  if (restored) {
    memorySession = restored;
  }
  return memorySession;
}

export function getAccessToken(): string | null {
  return getAuthSession()?.accessToken ?? null;
}

export function setAuthSession(accessToken: string, expiresInSeconds = 3600): AuthSession {
  const session: AuthSession = {
    accessToken,
    expiresAt: Date.now() + Math.max(expiresInSeconds, 1) * 1000,
  };
  memorySession = session;
  writeStoredSession(session);
  emitSessionChange();
  return session;
}

export function clearAuthSession(): void {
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

export function onAuthExpired(listener: () => void): () => void {
  expiredListeners.add(listener);
  return () => {
    expiredListeners.delete(listener);
  };
}

export function notifyAuthExpired(): void {
  clearAuthSession();
  for (const listener of expiredListeners) {
    listener();
  }
}

export function registerSilentRefreshHandler(
  handler: SilentRefreshHandler | null,
): void {
  silentRefreshHandler = handler;
}

/** Collapse concurrent 401 token refresh attempts behind a single in-flight promise. */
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
