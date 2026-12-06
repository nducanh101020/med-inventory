'use client';

import { useMemo } from 'react';
import useSWR from 'swr';
import { useAuth } from '@/lib/auth/auth-context';
import { settingsService } from '@/services/settings.service';
import type { SheetSettingsResponse } from '@/services/types';

export function useSheetSettings() {
  const { status, sessionId } = useAuth();
  const shouldFetch = status === 'authenticated' && Boolean(sessionId);

  const swrKey = useMemo(
    () => (shouldFetch ? (['settings/sheets', sessionId] as const) : null),
    [shouldFetch, sessionId],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<SheetSettingsResponse>(
      swrKey,
      () => settingsService.getSheetSettings(),
      {
        revalidateOnFocus: false,
        shouldRetryOnError: false,
      },
    );

  return {
    data,
    error,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    mutate,
  };
}
