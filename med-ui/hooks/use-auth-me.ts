'use client';

import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { useAuth } from '@/lib/auth/auth-context';
import { authService } from '@/services/auth.service';
import type { AuthMeResponse } from '@/services/types';

export function useAuthMe() {
  const { status, accessToken } = useAuth();
  const shouldFetch = status === 'authenticated' && Boolean(accessToken);

  const swrKey = useMemo(
    () => (shouldFetch ? (['auth/me', accessToken] as const) : null),
    [shouldFetch, accessToken],
  );

  const { data, error, isLoading, isValidating, mutate } = useSWR<AuthMeResponse>(
    swrKey,
    () => authService.getMe(false),
    {
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      shouldRetryOnError: false,
    },
  );

  const refreshPermissions = useCallback(async () => {
    if (!swrKey) {
      return undefined;
    }
    return mutate(() => authService.getMe(true), {
      revalidate: false,
    });
  }, [mutate, swrKey]);

  return {
    authMe: data,
    error,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshPermissions,
  };
}
