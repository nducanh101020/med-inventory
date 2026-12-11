'use client';

import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { useAuth } from '@/lib/auth/auth-context';
import { tendersService } from '@/services/tenders.service';
import type { TendersResponse } from '@/services/types';

function useTendersModule(
  keyPrefix: 'tenders' | 'chemical-tenders',
  fetcher: (refresh: boolean) => Promise<TendersResponse>,
  enabled = true,
) {
  const { status, sessionId } = useAuth();
  const shouldFetch = enabled && status === 'authenticated' && Boolean(sessionId);

  const swrKey = useMemo(
    () => (shouldFetch ? ([keyPrefix, sessionId] as const) : null),
    [keyPrefix, shouldFetch, sessionId],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<TendersResponse>(swrKey, () => fetcher(false), {
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      shouldRetryOnError: false,
    });

  const refresh = useCallback(async () => {
    if (!swrKey) {
      return undefined;
    }
    return mutate(() => fetcher(true), {
      revalidate: false,
    });
  }, [fetcher, mutate, swrKey]);

  return {
    data,
    error,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshTenders: refresh,
  };
}

export function useTenders(enabled = true) {
  return useTendersModule('tenders', tendersService.getTenders, enabled);
}

export function useChemicalTenders(enabled = true) {
  return useTendersModule(
    'chemical-tenders',
    tendersService.getChemicalTenders,
    enabled,
  );
}
