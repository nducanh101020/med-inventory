import { apiRequest } from '@/lib/api/api-client';
import type { AuthMeResponse } from './types';

export const authService = {
  getMe(refresh = false): Promise<AuthMeResponse> {
    return apiRequest<AuthMeResponse>('/auth/me', {
      query: refresh ? { refresh: true } : undefined,
    });
  },
};
