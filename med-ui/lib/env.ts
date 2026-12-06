import { z } from 'zod';

const clientEnvSchema = z.object({
  apiBaseUrl: z
    .string()
    .trim()
    .min(1, 'NEXT_PUBLIC_API_BASE_URL is required')
    .url('NEXT_PUBLIC_API_BASE_URL must be a valid URL')
    .transform((url) => url.replace(/\/+$/, '')),
  googleClientId: z.string().trim(),
  feedbackWebhookUrl: z.string().trim(),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

/** Read and validate public client environment variables using static dot access for Next.js bundling. */
export function getClientEnv(): ClientEnv {
  return clientEnvSchema.parse({
    apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? '',
    googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '',
    feedbackWebhookUrl: process.env.NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL ?? '',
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

/** Require a configured Google Apps Script Web App URL before submitting UX feedback. */
export function requireFeedbackWebhookUrl(): string {
  const { feedbackWebhookUrl } = getClientEnv();
  if (!feedbackWebhookUrl) {
    throw new Error(
      'Chưa cấu hình NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL để gửi feedback.',
    );
  }
  const parsed = z.string().url().safeParse(feedbackWebhookUrl);
  if (!parsed.success) {
    throw new Error('NEXT_PUBLIC_FEEDBACK_WEBHOOK_URL không phải URL hợp lệ.');
  }
  return parsed.data;
}
