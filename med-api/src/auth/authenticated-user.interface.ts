import type { VerifiedGoogleUser } from './google-token-verifier.port';

export interface AuthenticatedUser extends VerifiedGoogleUser {
  accessToken: string;
}

export interface AuthenticatedRequest {
  headers: {
    authorization?: string;
  };
  user: AuthenticatedUser;
}
