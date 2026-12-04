import { Controller, Get, Query, Req } from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../auth/authenticated-user.interface';
import { TendersService } from './tenders.service';
import type { TendersResponse } from './tenders.types';

const tendersQuerySchema = z
  .object({
    refresh: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
  })
  .strict();

type TendersQuery = z.infer<typeof tendersQuerySchema>;

@Controller({ path: 'tenders', version: '1' })
export class TendersController {
  constructor(private readonly tendersService: TendersService) {}

  @Get()
  getTenders(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: tendersQuerySchema }) query: TendersQuery,
  ): Promise<TendersResponse> {
    return this.tendersService.getTenders(request.user, query.refresh);
  }
}
