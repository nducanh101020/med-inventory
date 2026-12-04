import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { configureApp } from './app.bootstrap';
import { AppModule } from './app.module';
import { ShutdownService } from './health/shutdown.service';

async function bootstrap(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';
  const app = await NestFactory.create(AppModule, {
    logger: isProd
      ? ['error', 'warn', 'log']
      : ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  app.use(helmet());

  const config = configureApp(app);
  const logger = new Logger('Bootstrap');
  const shutdownService = app.get(ShutdownService);

  const server = await app.listen(config.port);
  server.setTimeout(30000);

  logger.log(
    `Application running on port ${config.port} (${config.nodeEnv}, prefix /${config.apiPrefix}/v1)`,
  );

  let isClosing = false;
  const handleSignal = (signal: NodeJS.Signals): void => {
    if (isClosing) {
      return;
    }
    isClosing = true;
    logger.log(`Received ${signal}, starting graceful shutdown`);
    shutdownService.markShuttingDown();

    const forceTimer = setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 30000);
    forceTimer.unref();

    server.close(() => {
      void app
        .close()
        .then(() => {
          clearTimeout(forceTimer);
          process.exit(0);
        })
        .catch((err: unknown) => {
          logger.error('Error during shutdown', err);
          process.exit(1);
        });
    });
  };

  process.on('SIGTERM', handleSignal);
  process.on('SIGINT', handleSignal);
}

void bootstrap();
