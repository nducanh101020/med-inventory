import { registerAs } from '@nestjs/config';
import { DEFAULT_CORS_ORIGINS } from './env.validation';

export interface SpreadsheetConfig {
  tendersId: string;
  chemicalTendersId: string;
  retailId: string;
  mainId: string;
}

export interface AppConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  apiPrefix: string;
  corsOrigins: string[];
  logLevel: string;
  throttleTtlMs: number;
  throttleLimit: number;
  spreadsheets: SpreadsheetConfig;
  cacheTtlMs: number;
  tokenCacheTtlMs: number;
}

export const appConfig = registerAs(
  'app',
  (): AppConfig => ({
    nodeEnv:
      (process.env.NODE_ENV as AppConfig['nodeEnv']) || 'development',
    port: Number.parseInt(process.env.PORT ?? '3000', 10),
    apiPrefix: process.env.API_PREFIX || 'api',
    corsOrigins: (process.env.CORS_ORIGINS?.trim() || DEFAULT_CORS_ORIGINS)
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    logLevel: process.env.LOG_LEVEL || 'log',
    throttleTtlMs: Number.parseInt(process.env.THROTTLE_TTL_MS ?? '60000', 10),
    throttleLimit: Number.parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
    spreadsheets: {
      tendersId: (process.env.SPREADSHEET_TENDERS_ID ?? '').trim(),
      chemicalTendersId: (
        process.env.SPREADSHEET_CHEMICAL_TENDERS_ID ?? ''
      ).trim(),
      retailId: (process.env.SPREADSHEET_RETAIL_ID ?? '').trim(),
      mainId: (process.env.SPREADSHEET_MAIN_ID ?? '').trim(),
    },
    cacheTtlMs: Number.parseInt(process.env.CACHE_TTL_MS ?? '90000', 10),
    tokenCacheTtlMs: Number.parseInt(
      process.env.TOKEN_CACHE_TTL_MS ?? '300000',
      10,
    ),
  }),
);
