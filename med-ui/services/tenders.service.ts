import { apiRequest } from '@/lib/api/api-client';
import type { MonthlyInvoicesResponse, TendersResponse } from './types';

export const tendersService = {
  getTenders(refresh = false): Promise<TendersResponse> {
    return apiRequest<TendersResponse>('/tenders', {
      query: refresh ? { refresh: true } : undefined,
    });
  },
  getMonthlyInvoices(refresh = false): Promise<MonthlyInvoicesResponse> {
    return apiRequest<MonthlyInvoicesResponse>('/tenders/monthly-invoices', {
      query: refresh ? { refresh: true } : undefined,
    });
  },
  getChemicalTenders(refresh = false): Promise<TendersResponse> {
    return apiRequest<TendersResponse>('/tenders/chemicals', {
      query: refresh ? { refresh: true } : undefined,
    });
  },
  getCustomTenderSource(
    sourceId: string,
    refresh = false,
  ): Promise<TendersResponse> {
    return apiRequest<TendersResponse>(
      `/tenders/sources/${encodeURIComponent(sourceId)}`,
      {
        query: refresh ? { refresh: true } : undefined,
      },
    );
  },
};
