import { z } from 'zod';

export const DEFAULT_CORS_ORIGINS =
  'http://localhost:3000,http://localhost:3001';

export const envValidationSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  API_PREFIX: z.string().trim().min(1).default('api'),
  CORS_ORIGINS: z.string().trim().min(1).default(DEFAULT_CORS_ORIGINS),
  LOG_LEVEL: z
    .enum(['error', 'warn', 'log', 'debug', 'verbose'])
    .default('log'),
  THROTTLE_TTL_MS: z.coerce.number().int().min(1000).default(60000),
  THROTTLE_LIMIT: z.coerce.number().int().min(1).default(100),
  SPREADSHEET_TENDERS_ID: z.string().trim().default(''),
  SPREADSHEET_CHEMICAL_TENDERS_ID: z.string().trim().default(''),
  SPREADSHEET_RETAIL_ID: z.string().trim().default(''),
  SPREADSHEET_MAIN_ID: z.string().trim().default(''),
  CACHE_TTL_MS: z.coerce.number().int().min(1000).default(90000),
  TOKEN_CACHE_TTL_MS: z.coerce.number().int().min(1000).default(300000),
});
