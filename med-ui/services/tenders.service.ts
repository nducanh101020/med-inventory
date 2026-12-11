import { apiRequest } from '@/lib/api/api-client';
import type { TendersResponse } from './types';

export const tendersService = {
  getTenders(refresh = false): Promise<TendersResponse> {
    return apiRequest<TendersResponse>('/tenders', {
      query: refresh ? { refresh: true } : undefined,
    });
  },
  getChemicalTenders(refresh = false): Promise<TendersResponse> {
    return apiRequest<TendersResponse>('/tenders/chemicals', {
      query: refresh ? { refresh: true } : undefined,
    });
  },
};
