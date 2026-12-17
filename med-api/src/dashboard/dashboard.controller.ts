import { Controller, Get, Query, Req } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/authenticated-user.interface';
import {
  type DateRangeRefreshQuery,
  dateRangeRefreshQuerySchema,
} from '../common/schemas/date-range-query.schema';
import { DashboardService } from './dashboard.service';
import type { DashboardOverviewResponse } from './dashboard.types';

@Controller({ path: 'dashboard', version: '1' })
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  getOverview(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: dateRangeRefreshQuerySchema }) query: DateRangeRefreshQuery,
  ): Promise<DashboardOverviewResponse> {
    return this.dashboardService.getOverview(request.user, query);
  }
}
