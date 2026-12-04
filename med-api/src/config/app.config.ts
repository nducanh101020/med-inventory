import { registerAs } from '@nestjs/config';

export interface AppConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  apiPrefix: string;
  corsOrigins: string[];
  logLevel: string;
  throttleTtlMs: number;
  throttleLimit: number;
}

export const appConfig = registerAs(
  'app',
  (): AppConfig => ({
    nodeEnv:
      (process.env.NODE_ENV as AppConfig['nodeEnv']) || 'development',
    port: Number.parseInt(process.env.PORT ?? '3000', 10),
    apiPrefix: process.env.API_PREFIX || 'api',
    corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    logLevel: process.env.LOG_LEVEL || 'log',
    throttleTtlMs: Number.parseInt(process.env.THROTTLE_TTL_MS ?? '60000', 10),
    throttleLimit: Number.parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
  }),
);
