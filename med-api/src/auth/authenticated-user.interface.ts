import type { Request } from 'express';
import type { VerifiedGoogleUser } from './google-token-verifier.port';

export interface AuthenticatedUser extends VerifiedGoogleUser {
  accessToken: string;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}
