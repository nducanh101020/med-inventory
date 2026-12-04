import { Controller, Get, Query, Req } from '@nestjs/common';
import {
  type RefreshQuery,
  refreshQuerySchema,
} from '../common/schemas/refresh-query.schema';
import type { AuthenticatedRequest } from './authenticated-user.interface';
import { type AuthMeResponse, AuthService } from './auth.service';

@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  getMe(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: refreshQuerySchema }) query: RefreshQuery,
  ): Promise<AuthMeResponse> {
    return this.authService.getMe(request.user, query.refresh);
  }
}
