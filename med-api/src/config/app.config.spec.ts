import { afterEach, describe, expect, it } from 'vitest';
import { appConfig } from './app.config';
import { envValidationSchema } from './env.validation';

describe('appConfig CORS alignment', () => {
  const originalCorsOrigins = process.env.CORS_ORIGINS;

  afterEach(() => {
    if (originalCorsOrigins === undefined) {
      delete process.env.CORS_ORIGINS;
    } else {
      process.env.CORS_ORIGINS = originalCorsOrigins;
    }
  });

  it('includes concurrent local dev ports 3000 and 3001 by default', () => {
    delete process.env.CORS_ORIGINS;

    const validated = envValidationSchema.parse({});
    expect(validated.CORS_ORIGINS).toBe(
      'http://localhost:3000,http://localhost:3001',
    );

    const config = appConfig();
    expect(config.corsOrigins).toEqual([
      'http://localhost:3000',
      'http://localhost:3001',
    ]);
  });

  it('parses and trims comma-separated production origins', () => {
    process.env.CORS_ORIGINS =
      ' https://med-ui.example.com , http://localhost:3001 , ';

    const config = appConfig();
    expect(config.corsOrigins).toEqual([
      'https://med-ui.example.com',
      'http://localhost:3001',
    ]);
  });
});
