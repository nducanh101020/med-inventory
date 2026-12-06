import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { SheetsModule } from '../sheets/sheets.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GoogleAuthGuard } from './google-auth.guard';
import { GoogleTokenVerifierAdapter } from './google-token-verifier.adapter';
import { GOOGLE_TOKEN_VERIFIER } from './google-token-verifier.port';
import { TokenSessionService } from './token-session.service';

@Module({
  imports: [SheetsModule, SettingsModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenSessionService,
    GoogleAuthGuard,
    {
      provide: GOOGLE_TOKEN_VERIFIER,
      useFactory: () => new GoogleTokenVerifierAdapter(),
    },
  ],
  exports: [GoogleAuthGuard, TokenSessionService, GOOGLE_TOKEN_VERIFIER],
})
export class AuthModule {}
