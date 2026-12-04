import {
  BadGatewayException,
  Inject,
  Injectable,
  Optional,
} from '@nestjs/common';
import type {
  GoogleTokenVerifierPort,
  VerifiedGoogleUser,
} from './google-token-verifier.port';

export const AUTH_FETCH = Symbol('AUTH_FETCH');

interface GoogleUserInfoPayload {
  sub?: string;
  email?: string;
  name?: string;
}

@Injectable()
export class GoogleTokenVerifierAdapter implements GoogleTokenVerifierPort {
  private readonly fetchFn: typeof fetch;

  constructor(@Optional() @Inject(AUTH_FETCH) fetchFn?: typeof fetch) {
    this.fetchFn = fetchFn ?? globalThis.fetch;
  }

  async verify(accessToken: string): Promise<VerifiedGoogleUser | null> {
    const response = await this.fetchFn(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    if (response.status === 401 || response.status === 403) {
      return null;
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `Google userinfo request failed with status ${response.status}`,
      );
    }

    const payload = (await response.json()) as GoogleUserInfoPayload;
    if (!payload.sub || !payload.email) {
      return null;
    }

    return {
      sub: payload.sub,
      email: payload.email,
      ...(payload.name ? { name: payload.name } : {}),
    };
  }
}
