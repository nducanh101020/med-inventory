'use client';

import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { useAuth } from '@/lib/auth/auth-context';
import { mainWarehouseService } from '@/services/main-warehouse.service';
import type {
  MainHistoryFilter,
  MainHistoryResponse,
  MainWarehouseResponse,
} from '@/services/types';

export function useMainWarehouse() {
  const { status, sessionId } = useAuth();
  const shouldFetch = status === 'authenticated' && Boolean(sessionId);

  const swrKey = useMemo(
    () => (shouldFetch ? (['main-warehouse', sessionId] as const) : null),
    [shouldFetch, sessionId],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<MainWarehouseResponse>(
      swrKey,
      () => mainWarehouseService.getMainWarehouse(false),
      {
        revalidateOnFocus: false,
        dedupingInterval: 30_000,
        shouldRetryOnError: false,
      },
    );

  const refreshMainWarehouse = useCallback(async () => {
    if (!swrKey) {
      return undefined;
    }
    return mutate(() => mainWarehouseService.getMainWarehouse(true), {
      revalidate: false,
    });
  }, [mutate, swrKey]);

  return {
    data,
    error,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshMainWarehouse,
  };
}

export function useMainHistory(
  maVt: string | null,
  filter: MainHistoryFilter,
) {
  const { status, sessionId } = useAuth();
  const shouldFetch =
    status === 'authenticated' && Boolean(sessionId) && Boolean(maVt);

  const normalizedFrom = filter.from?.trim() || undefined;
  const normalizedTo = filter.to?.trim() || undefined;
  const normalizedDepartment = filter.department?.trim() || undefined;

  const swrKey = useMemo(
    () =>
      shouldFetch && maVt
        ? ([
            'main-warehouse/history',
            sessionId,
            maVt,
            normalizedFrom ?? '',
            normalizedTo ?? '',
            normalizedDepartment ?? '',
          ] as const)
        : null,
    [
      shouldFetch,
      sessionId,
      maVt,
      normalizedFrom,
      normalizedTo,
      normalizedDepartment,
    ],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<MainHistoryResponse>(
      swrKey,
      () =>
        mainWarehouseService.getMainHistory(maVt as string, {
          from: normalizedFrom,
          to: normalizedTo,
          department: normalizedDepartment,
          refresh: false,
        }),
      {
        revalidateOnFocus: false,
        dedupingInterval: 30_000,
        shouldRetryOnError: false,
      },
    );

  const refreshHistory = useCallback(async () => {
    if (!swrKey || !maVt) {
      return undefined;
    }
    return mutate(
      () =>
        mainWarehouseService.getMainHistory(maVt, {
          from: normalizedFrom,
          to: normalizedTo,
          department: normalizedDepartment,
          refresh: true,
        }),
      { revalidate: false },
    );
  }, [mutate, swrKey, maVt, normalizedFrom, normalizedTo, normalizedDepartment]);

  return {
    data,
    error,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshHistory,
  };
}
