import { Controller, Get, Query, Req } from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedRequest } from './authenticated-user.interface';
import { type AuthMeResponse, AuthService } from './auth.service';

const authMeQuerySchema = z
  .object({
    refresh: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
  })
  .strict();

type AuthMeQuery = z.infer<typeof authMeQuerySchema>;

@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  getMe(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: authMeQuerySchema }) query: AuthMeQuery,
  ): Promise<AuthMeResponse> {
    return this.authService.getMe(request.user, query.refresh);
  }
}
