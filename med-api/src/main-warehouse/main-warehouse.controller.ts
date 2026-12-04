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
  MainHistoryResponse,
  MainWarehouseResponse,
} from './main-warehouse.types';

const maVtParamSchema = z.string().trim().min(1).max(64);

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

  @Get(':maVt/history')
  getItemHistory(
    @Req() request: AuthenticatedRequest,
    @Param('maVt', { schema: maVtParamSchema }) maVt: string,
    @Query({ schema: historyFilterQuerySchema }) query: HistoryFilterQuery,
  ): Promise<MainHistoryResponse> {
    return this.mainWarehouseService.getItemHistory(request.user, maVt, query);
  }
}
