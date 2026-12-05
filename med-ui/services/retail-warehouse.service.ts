import { apiRequest } from '@/lib/api/api-client';
import type {
  RetailHistoryFilter,
  RetailHistoryResponse,
  RetailWarehouseResponse,
} from './types';

export interface RetailWarehouseQueryOptions {
  from?: string;
  to?: string;
  refresh?: boolean;
}

export interface RetailHistoryQueryOptions extends RetailHistoryFilter {
  refresh?: boolean;
}

export const retailWarehouseService = {
  getRetailWarehouse(
    options: RetailWarehouseQueryOptions = {},
  ): Promise<RetailWarehouseResponse> {
    return apiRequest<RetailWarehouseResponse>('/retail-warehouse', {
      query: {
        from: options.from,
        to: options.to,
        refresh: options.refresh ? true : undefined,
      },
    });
  },

  getRetailHistory(
    idVt: string,
    options: RetailHistoryQueryOptions = {},
  ): Promise<RetailHistoryResponse> {
    const encodedIdVt = encodeURIComponent(idVt);
    return apiRequest<RetailHistoryResponse>(
      `/retail-warehouse/${encodedIdVt}/history`,
      {
        query: {
          from: options.from,
          to: options.to,
          department: options.department,
          refresh: options.refresh ? true : undefined,
        },
      },
    );
  },
};
