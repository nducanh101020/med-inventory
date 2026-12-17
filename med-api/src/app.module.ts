import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { EdgeThrottlerStorage } from './common/throttler/edge-throttler.storage';
import { AuthModule } from './auth/auth.module';
import { GoogleAuthGuard } from './auth/google-auth.guard';
import { AppConfig, appConfig, envValidationSchema } from './config';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthModule } from './health/health.module';
import { MainWarehouseModule } from './main-warehouse/main-warehouse.module';
import { RetailWarehouseModule } from './retail-warehouse/retail-warehouse.module';
import { SettingsModule } from './settings/settings.module';
import { SheetsModule } from './sheets/sheets.module';
import { TendersModule } from './tenders/tenders.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
      validationSchema: envValidationSchema,
      envFilePath: [
        `.env.${process.env.NODE_ENV ?? 'development'}.local`,
        `.env.${process.env.NODE_ENV ?? 'development'}`,
        '.env.local',
        '.env',
      ],
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const config = configService.getOrThrow<AppConfig>('app');
        return {
          throttlers: [
            {
              name: 'default',
              ttl: config.throttleTtlMs,
              limit: config.throttleLimit,
            },
          ],
          storage: new EdgeThrottlerStorage(),
        };
      },
    }),
    SheetsModule,
    SettingsModule,
    AuthModule,
    HealthModule,
    TendersModule,
    RetailWarehouseModule,
    MainWarehouseModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: GoogleAuthGuard,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*path');
  }
}
