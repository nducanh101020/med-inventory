import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import {
  type RefreshQuery,
  refreshQuerySchema,
} from '../common/schemas/refresh-query.schema';
import type { AuthenticatedRequest } from '../auth/authenticated-user.interface';
import { tenderSourceIdSchema } from '../settings/sheet-config.schema';
import { TendersService } from './tenders.service';
import type {
  MonthlyInvoicesResponse,
  TendersResponse,
} from './tenders.types';

@Controller({ path: 'tenders', version: '1' })
export class TendersController {
  constructor(private readonly tendersService: TendersService) {}

  @Get()
  getTenders(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: refreshQuerySchema }) query: RefreshQuery,
  ): Promise<TendersResponse> {
    return this.tendersService.getTenders(request.user, query.refresh);
  }

  @Get('chemicals')
  getChemicalTenders(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: refreshQuerySchema }) query: RefreshQuery,
  ): Promise<TendersResponse> {
    return this.tendersService.getChemicalTenders(request.user, query.refresh);
  }

  @Get('monthly-invoices')
  getMonthlyInvoices(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: refreshQuerySchema }) query: RefreshQuery,
  ): Promise<MonthlyInvoicesResponse> {
    return this.tendersService.getMonthlyInvoices(request.user, query.refresh);
  }

  @Get('sources/:sourceId')
  getCustomTenderSource(
    @Req() request: AuthenticatedRequest,
    @Param('sourceId', { schema: tenderSourceIdSchema }) sourceId: string,
    @Query({ schema: refreshQuerySchema }) query: RefreshQuery,
  ): Promise<TendersResponse> {
    return this.tendersService.getCustomTenderSource(
      request.user,
      sourceId,
      query.refresh,
    );
  }
}
