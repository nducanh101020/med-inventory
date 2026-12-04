import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../auth/authenticated-user.interface';
import {
  type DateRangeRefreshQuery,
  dateRangeRefreshQuerySchema,
  type RetailHistoryQuery,
  retailHistoryQuerySchema,
} from '../common/schemas/date-range-query.schema';
import { RetailWarehouseService } from './retail-warehouse.service';
import type {
  RetailHistoryResponse,
  RetailWarehouseResponse,
} from './retail-warehouse.types';

const idVtParamSchema = z.string().trim().min(1).max(64);

@Controller({ path: 'retail-warehouse', version: '1' })
export class RetailWarehouseController {
  constructor(
    private readonly retailWarehouseService: RetailWarehouseService,
  ) {}

  @Get()
  getRetailWarehouse(
    @Req() request: AuthenticatedRequest,
    @Query({ schema: dateRangeRefreshQuerySchema }) query: DateRangeRefreshQuery,
  ): Promise<RetailWarehouseResponse> {
    return this.retailWarehouseService.getRetailWarehouse(request.user, query);
  }

  @Get(':idVt/history')
  getItemHistory(
    @Req() request: AuthenticatedRequest,
    @Param('idVt', { schema: idVtParamSchema }) idVt: string,
    @Query({ schema: retailHistoryQuerySchema }) query: RetailHistoryQuery,
  ): Promise<RetailHistoryResponse> {
    return this.retailWarehouseService.getItemHistory(
      request.user,
      idVt,
      query,
    );
  }
}
