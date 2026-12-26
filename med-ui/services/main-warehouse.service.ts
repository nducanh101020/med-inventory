import { apiRequest } from '@/lib/api/api-client';
import type {
  MainDepartmentUsageResponse,
  MainHistoryFilter,
  MainHistoryResponse,
  MainMonthlyDepartmentReportResponse,
  MainWarehouseResponse,
} from './types';

export interface MainHistoryQueryOptions extends MainHistoryFilter {
  refresh?: boolean;
}

export const mainWarehouseService = {
  getMainWarehouse(refresh = false): Promise<MainWarehouseResponse> {
    return apiRequest<MainWarehouseResponse>('/main-warehouse', {
      query: refresh ? { refresh: true } : undefined,
    });
  },

  getDepartmentUsage(refresh = false): Promise<MainDepartmentUsageResponse> {
    return apiRequest<MainDepartmentUsageResponse>(
      '/main-warehouse/department-usage',
      {
        query: refresh ? { refresh: true } : undefined,
      },
    );
  },

  getMonthlyDepartmentReport(options?: {
    month?: string;
    refresh?: boolean;
  }): Promise<MainMonthlyDepartmentReportResponse> {
    return apiRequest<MainMonthlyDepartmentReportResponse>(
      '/main-warehouse/monthly-department-report',
      {
        query: {
          month: options?.month || undefined,
          refresh: options?.refresh ? true : undefined,
        },
      },
    );
  },

  getMainHistory(
    maVt: string,
    options: MainHistoryQueryOptions = {},
  ): Promise<MainHistoryResponse> {
    const encodedMaVt = encodeURIComponent(maVt);
    return apiRequest<MainHistoryResponse>(
      `/main-warehouse/${encodedMaVt}/history`,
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
