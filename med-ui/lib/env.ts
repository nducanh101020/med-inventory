import { z } from 'zod';

const DEFAULT_LOCAL_API_BASE_URL = 'http://localhost:3000/api/v1';

const clientEnvSchema = z.object({
  apiBaseUrl: z
    .string()
    .trim()
    .url('NEXT_PUBLIC_API_BASE_URL must be a valid URL')
    .transform((url) => url.replace(/\/+$/, '')),
  googleClientId: z.string().trim(),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

/** Read and validate public client environment variables using static dot access for Next.js bundling. */
export function getClientEnv(): ClientEnv {
  return clientEnvSchema.parse({
    apiBaseUrl:
      process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || DEFAULT_LOCAL_API_BASE_URL,
    googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? '',
  });
}

/** Require a configured Google OAuth Client ID before triggering Google Identity Services. */
export function requireGoogleClientId(): string {
  const { googleClientId } = getClientEnv();
  if (!googleClientId) {
    throw new Error('NEXT_PUBLIC_GOOGLE_CLIENT_ID is not configured');
  }
  return googleClientId;
}
