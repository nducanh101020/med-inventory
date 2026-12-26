import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../auth/authenticated-user.interface';
import {
  type HistoryFilterQuery,
  historyFilterQuerySchema,
} from '../common/schemas/date-range-query.schema';
import {
  type RefreshQuery,
  refreshQuerySchema,
} from '../common/schemas/refresh-query.schema';
import { MainWarehouseService } from './main-warehouse.service';
import type {
  MainDepartmentUsageResponse,
  MainHistoryResponse,
  MainMonthlyDepartmentReportResponse,
  MainWarehouseResponse,
} from './main-warehouse.types';

const maVtParamSchema = z.string().trim().min(1).max(64);
const monthlyReportQuerySchema = z
  .object({
    refresh: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
    month: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}$/, 'month must be YYYY-MM')
      .optional(),
  })
  .strict();
type MonthlyReportQuery = z.infer<typeof monthlyReportQuerySchema>;

@Controller({ path: 'main-warehouse', version: '1' })
export class MainWarehouseController {
  constructor(private readonly mainWarehouseService: MainWarehouseService) {}

  @Get()
  getMainWarehouse(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: refreshQuerySchema }) query: RefreshQuery,
  ): Promise<MainWarehouseResponse> {
    return this.mainWarehouseService.getMainWarehouse(request.user, {
      refresh: query.refresh,
    });
  }

  @Get('department-usage')
  getDepartmentUsage(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: refreshQuerySchema }) query: RefreshQuery,
  ): Promise<MainDepartmentUsageResponse> {
    return this.mainWarehouseService.getDepartmentUsage(request.user, {
      refresh: query.refresh,
    });
  }

  @Get('monthly-department-report')
  getMonthlyDepartmentReport(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: monthlyReportQuerySchema }) query: MonthlyReportQuery,
  ): Promise<MainMonthlyDepartmentReportResponse> {
    return this.mainWarehouseService.getMonthlyDepartmentReport(request.user, {
      refresh: query.refresh,
      month: query.month,
    });
  }

  @Get(':maVt/history')
  getItemHistory(
    @Req() request: AuthenticatedRequest,
    @Param('maVt', { schema: maVtParamSchema }) maVt: string,
    @Query({ schema: historyFilterQuerySchema }) query: HistoryFilterQuery,
  ): Promise<MainHistoryResponse> {
    return this.mainWarehouseService.getItemHistory(request.user, maVt, query);
  }
}
