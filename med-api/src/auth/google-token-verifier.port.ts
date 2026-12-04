export const GOOGLE_TOKEN_VERIFIER = Symbol('GOOGLE_TOKEN_VERIFIER');

export interface VerifiedGoogleUser {
  sub: string;
  email: string;
  name?: string;
}

export interface GoogleTokenVerifierPort {
  verify(accessToken: string): Promise<VerifiedGoogleUser | null>;
}
