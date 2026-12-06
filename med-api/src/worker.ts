import type { Server } from 'node:http';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { configureApp } from './app.bootstrap';
import { AppModule } from './app.module';
import { workerEnvStorage } from './config/worker-env.context';

export { workerEnvStorage };

function syncStringEnvVars(env: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === 'string' && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export async function createNestHttpServer(
  env: Record<string, unknown> = {},
): Promise<Server> {
  syncStringEnvVars(env);

  const isProd = process.env.NODE_ENV === 'production';
  const app = await NestFactory.create(AppModule, {
    logger: isProd
      ? ['error', 'warn', 'log']
      : ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  app.use(helmet());
  configureApp(app);
  await app.init();

  return app.getHttpServer() as Server;
}
