import { BadGatewayException, Injectable } from '@nestjs/common';
import type {
  GoogleTokenVerifierPort,
  VerifiedGoogleUser,
} from './google-token-verifier.port';

interface GoogleUserInfoPayload {
  sub?: string;
  email?: string;
  name?: string;
}

@Injectable()
export class GoogleTokenVerifierAdapter implements GoogleTokenVerifierPort {
  constructor(
    private readonly fetchFn: typeof fetch = (...args) =>
      globalThis.fetch(...args),
  ) {}

  async verify(accessToken: string): Promise<VerifiedGoogleUser | null> {
    let response: Response;
    const doFetch = this.fetchFn;
    try {
      response = await doFetch(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
    } catch (error) {
      throw new BadGatewayException(
        'Google userinfo network request failed',
        { cause: error },
      );
    }

    if (response.status === 401 || response.status === 403) {
      return null;
    }

    if (!response.ok) {
      throw new BadGatewayException(
        `Google userinfo request failed with status ${response.status}`,
      );
    }

    let payload: GoogleUserInfoPayload;
    try {
      payload = (await response.json()) as GoogleUserInfoPayload;
    } catch (error) {
      throw new BadGatewayException(
        'Google userinfo returned invalid JSON',
        { cause: error },
      );
    }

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
