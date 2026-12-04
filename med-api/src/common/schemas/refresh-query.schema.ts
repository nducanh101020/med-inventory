import { z } from 'zod';

export const refreshQuerySchema = z
  .object({
    refresh: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
  })
  .strict();

export type RefreshQuery = z.infer<typeof refreshQuerySchema>;
