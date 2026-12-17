import { apiRequest } from '@/lib/api/api-client';
import type { DashboardOverviewResponse } from './types';

export interface DashboardOverviewQueryOptions {
  from?: string;
  to?: string;
  refresh?: boolean;
}

export const dashboardService = {
  getOverview(
    options: DashboardOverviewQueryOptions = {},
  ): Promise<DashboardOverviewResponse> {
    return apiRequest<DashboardOverviewResponse>('/dashboard', {
      query: {
        from: options.from,
        to: options.to,
        refresh: options.refresh ? true : undefined,
      },
    });
  },
};
