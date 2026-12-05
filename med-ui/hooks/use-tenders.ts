'use client';

import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { useAuth } from '@/lib/auth/auth-context';
import { tendersService } from '@/services/tenders.service';
import type { TendersResponse } from '@/services/types';

export function useTenders() {
  const { status, sessionId } = useAuth();
  const shouldFetch = status === 'authenticated' && Boolean(sessionId);

  const swrKey = useMemo(
    () => (shouldFetch ? (['tenders', sessionId] as const) : null),
    [shouldFetch, sessionId],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<TendersResponse>(swrKey, () => tendersService.getTenders(false), {
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      shouldRetryOnError: false,
    });

  const refreshTenders = useCallback(async () => {
    if (!swrKey) {
      return undefined;
    }
    return mutate(() => tendersService.getTenders(true), {
      revalidate: false,
    });
  }, [mutate, swrKey]);

  return {
    data,
    error,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshTenders,
  };
}
