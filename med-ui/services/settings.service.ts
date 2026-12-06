import { apiRequest } from '@/lib/api/api-client';
import type {
  SheetSettingsResponse,
  UpdateSheetSettingsPayload,
} from './types';

export const settingsService = {
  getSheetSettings(): Promise<SheetSettingsResponse> {
    return apiRequest<SheetSettingsResponse>('/settings/sheets');
  },

  updateSheetSettings(
    payload: UpdateSheetSettingsPayload,
  ): Promise<SheetSettingsResponse> {
    return apiRequest<SheetSettingsResponse>('/settings/sheets', {
      method: 'PUT',
      body: payload,
    });
  },

  resetSheetSettings(): Promise<SheetSettingsResponse> {
    return apiRequest<SheetSettingsResponse>('/settings/sheets', {
      method: 'DELETE',
    });
  },
};
