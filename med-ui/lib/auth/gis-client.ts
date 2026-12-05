import { requireGoogleClientId } from '@/lib/env';

export const GOOGLE_REQUIRED_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets.readonly',
  'openid',
  'email',
  'profile',
] as const;

export interface GoogleTokenResult {
  accessToken: string;
  expiresInSeconds: number;
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleOAuth2Namespace {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    prompt?: string;
    callback: (response: GisTokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => GisTokenClient;
  hasGrantedAllScopes: (
    tokenResponse: GisTokenResponse,
    firstScope: string,
    ...restScopes: string[]
  ) => boolean;
  revoke?: (token: string, done?: () => void) => void;
}

interface WindowWithGoogle extends Window {
  google?: {
    accounts?: {
      oauth2?: GoogleOAuth2Namespace;
    };
  };
}

function getOAuth2Namespace(): GoogleOAuth2Namespace | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return (window as WindowWithGoogle).google?.accounts?.oauth2 ?? null;
}

const DEFAULT_SILENT_REFRESH_TIMEOUT_MS = 8000;

function requestToken(options: {
  prompt: string;
  timeoutMs?: number;
}): Promise<GoogleTokenResult> {
  const oauth2 = getOAuth2Namespace();
  if (!oauth2) {
    return Promise.reject(
      new Error('Google Identity Services chưa sẵn sàng, vui lòng thử lại sau giây lát.'),
    );
  }

  const clientId = requireGoogleClientId();
  const [firstScope, ...restScopes] = GOOGLE_REQUIRED_SCOPES;

  return new Promise<GoogleTokenResult>((resolve, reject) => {
    let settled = false;
    const timer = options.timeoutMs
      ? window.setTimeout(() => {
          if (!settled) {
            settled = true;
            reject(new Error('Quá thời gian phản hồi từ Google OAuth.'));
          }
        }, options.timeoutMs)
      : null;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      fn();
    };

    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_REQUIRED_SCOPES.join(' '),
      callback: (response) => {
        if (response.error || !response.access_token) {
          finish(() =>
            reject(
              new Error(
                response.error_description ||
                  response.error ||
                  'Đăng nhập Google bị hủy hoặc không cấp token.',
              ),
            ),
          );
          return;
        }

        const grantedAll = oauth2.hasGrantedAllScopes(
          response,
          firstScope,
          ...restScopes,
        );
        if (!grantedAll) {
          finish(() =>
            reject(
              new Error(
                'Bạn cần cấp quyền xem Google Sheets (chỉ đọc) để sử dụng hệ thống.',
              ),
            ),
          );
          return;
        }

        finish(() =>
          resolve({
            accessToken: response.access_token as string,
            expiresInSeconds:
              typeof response.expires_in === 'number' && response.expires_in > 0
                ? response.expires_in
                : 3600,
          }),
        );
      },
      error_callback: (error) => {
        finish(() =>
          reject(
            new Error(
              error.message ||
                error.type ||
                'Không thể mở cửa sổ xác thực Google.',
            ),
          ),
        );
      },
    });

    client.requestAccessToken({ prompt: options.prompt });
  });
}

/** Open interactive Google OAuth consent prompt and require all spreadsheets.readonly + OIDC scopes. */
export function signInWithGoogleInteractive(): Promise<GoogleTokenResult> {
  return requestToken({ prompt: 'consent select_account' });
}

/** Attempt silent Google access_token renewal without disrupting the user; returns null on failure. */
export async function refreshGoogleTokenSilently(): Promise<GoogleTokenResult | null> {
  try {
    return await requestToken({
      prompt: '',
      timeoutMs: DEFAULT_SILENT_REFRESH_TIMEOUT_MS,
    });
  } catch {
    return null;
  }
}

/** Revoke an active Google access token on sign-out when GIS SDK is available. */
export function revokeGoogleToken(accessToken: string): void {
  const oauth2 = getOAuth2Namespace();
  if (!oauth2?.revoke || !accessToken) {
    return;
  }
  try {
    oauth2.revoke(accessToken);
  } catch {
    // Ignore revoke errors during client cleanup.
  }
}
