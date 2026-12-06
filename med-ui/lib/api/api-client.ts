import {
  getAuthSession,
  isAuthSessionExpired,
  notifyAuthExpired,
  refreshAccessTokenSingleFlight,
} from '@/lib/auth/token-store';
import { getClientEnv } from '@/lib/env';
import { ApiError, mapHttpStatusToErrorCode } from './api-error';

export type QueryValue = string | number | boolean | undefined | null;

export type ApiHttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface ApiRequestOptions {
  method?: ApiHttpMethod;
  query?: Record<string, QueryValue>;
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
}

function buildApiUrl(path: string, query?: Record<string, QueryValue>): string {
  const { apiBaseUrl } = getClientEnv();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${apiBaseUrl}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') {
        continue;
      }
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

async function parseErrorMessage(response: Response): Promise<{
  message: string;
  details?: unknown;
}> {
  const fallback = response.statusText || `HTTP ${response.status}`;
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body?.message)) {
      return { message: body.message.join(', '), details: body };
    }
    if (typeof body?.message === 'string' && body.message.trim()) {
      return { message: body.message, details: body };
    }
    return { message: fallback, details: body };
  } catch {
    return { message: fallback };
  }
}

async function executeFetch(
  url: string,
  accessToken: string,
  options?: ApiRequestOptions,
): Promise<Response> {
  const headers = new Headers(options?.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  headers.set('Accept', 'application/json');

  const hasBody = options?.body !== undefined;
  if (hasBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    return await fetch(url, {
      method: options?.method ?? 'GET',
      headers,
      body: hasBody ? JSON.stringify(options?.body) : undefined,
      signal: options?.signal,
    });
  } catch (error) {
    throw new ApiError(
      'NETWORK',
      error instanceof Error ? error.message : 'Network request failed',
    );
  }
}

async function refreshOrThrowExpired(): Promise<string> {
  const refreshedToken = await refreshAccessTokenSingleFlight();
  if (!refreshedToken) {
    notifyAuthExpired();
    throw new ApiError('UNAUTHENTICATED', 'Google session expired', {
      status: 401,
    });
  }
  return refreshedToken;
}

/** Typed fetch interceptor attaching Google Bearer tokens and retrying 401/expired tokens once. */
export async function apiRequest<T>(
  path: string,
  options?: ApiRequestOptions,
): Promise<T> {
  const session = getAuthSession();
  if (!session) {
    throw new ApiError('UNAUTHENTICATED', 'Missing Google access token');
  }

  const url = buildApiUrl(path, options?.query);
  let activeToken = isAuthSessionExpired(session)
    ? await refreshOrThrowExpired()
    : session.accessToken;

  let response = await executeFetch(url, activeToken, options);

  if (response.status === 401) {
    activeToken = await refreshOrThrowExpired();
    response = await executeFetch(url, activeToken, options);
    if (response.status === 401) {
      notifyAuthExpired();
      throw new ApiError('UNAUTHENTICATED', 'Google session rejected after retry', {
        status: 401,
      });
    }
  }

  if (!response.ok) {
    const { message, details } = await parseErrorMessage(response);
    throw new ApiError(mapHttpStatusToErrorCode(response.status), message, {
      status: response.status,
      details,
    });
  }

  return (await response.json()) as T;
}
