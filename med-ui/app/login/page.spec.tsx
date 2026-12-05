import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '@/app/login/page';
import { AuthProvider } from '@/lib/auth/auth-context';
import { clearAuthSession, getAccessToken } from '@/lib/auth/token-store';

const replaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: replaceMock,
  }),
  usePathname: () => '/login',
}));

function installMockGis(options: {
  accessToken?: string;
  expiresIn?: number;
  grantedAllScopes?: boolean;
  error?: string;
}) {
  const initTokenClient = vi.fn((config: {
    client_id: string;
    scope: string;
    callback: (response: {
      access_token?: string;
      expires_in?: number;
      error?: string;
      scope?: string;
    }) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => ({
    requestAccessToken: vi.fn(() => {
      if (options.error) {
        config.callback({ error: options.error });
        return;
      }
      config.callback({
        access_token: options.accessToken ?? 'gis-access-token',
        expires_in: options.expiresIn ?? 3600,
      });
    }),
  }));

  const hasGrantedAllScopes = vi.fn(
    () => options.grantedAllScopes ?? true,
  );

  Object.defineProperty(window, 'google', {
    configurable: true,
    writable: true,
    value: {
      accounts: {
        oauth2: {
          initTokenClient,
          hasGrantedAllScopes,
          revoke: vi.fn(),
        },
      },
    },
  });

  return { initTokenClient, hasGrantedAllScopes };
}

describe('Login page & Google GIS flow', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test/api/v1');
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'web-client-123.apps.googleusercontent.com');
    replaceMock.mockReset();
    clearAuthSession();
    window.history.replaceState({}, '', '/login');
  });

  afterEach(() => {
    clearAuthSession();
    delete (window as { google?: unknown }).google;
    vi.unstubAllEnvs();
  });

  it('signs in with required Google scopes and redirects to sanitized ?next route', async () => {
    window.history.replaceState({}, '', '/login?next=%2Fretail-warehouse');
    const { initTokenClient } = installMockGis({ accessToken: 'valid-gis-token' });
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: /đăng nhập bằng google/i }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/retail-warehouse');
    });

    expect(getAccessToken()).toBe('valid-gis-token');
    expect(initTokenClient).toHaveBeenCalledWith(
      expect.objectContaining({
        client_id: 'web-client-123.apps.googleusercontent.com',
        scope: expect.stringContaining(
          'https://www.googleapis.com/auth/spreadsheets.readonly',
        ),
      }),
    );
  });

  it('rejects partial scope grants without storing a session and displays an error', async () => {
    installMockGis({ grantedAllScopes: false });
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: /đăng nhập bằng google/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/google sheets/i);
    });
    expect(getAccessToken()).toBeNull();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('blocks unsafe external ?next URLs and falls back to /dashboard', async () => {
    window.history.replaceState({}, '', '/login?next=//evil.example/phish');
    installMockGis({ accessToken: 'safe-token' });
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: /đăng nhập bằng google/i }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows expired session notice when redirected with ?reason=expired', () => {
    window.history.replaceState({}, '', '/login?reason=expired');

    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/hết hạn/i);
  });
});
