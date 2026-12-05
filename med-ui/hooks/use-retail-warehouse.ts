'use client';

import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { useAuth } from '@/lib/auth/auth-context';
import { retailWarehouseService } from '@/services/retail-warehouse.service';
import type {
  RetailHistoryFilter,
  RetailHistoryResponse,
  RetailWarehouseResponse,
} from '@/services/types';

export function useRetailWarehouse(range: { from?: string; to?: string }) {
  const { status, sessionId } = useAuth();
  const normalizedFrom = range.from?.trim() || undefined;
  const normalizedTo = range.to?.trim() || undefined;
  const isInvalidRange = Boolean(
    normalizedFrom && normalizedTo && normalizedFrom > normalizedTo,
  );
  const shouldFetch =
    status === 'authenticated' && Boolean(sessionId) && !isInvalidRange;

  const swrKey = useMemo(
    () =>
      shouldFetch
        ? ([
            'retail-warehouse',
            sessionId,
            normalizedFrom ?? '',
            normalizedTo ?? '',
          ] as const)
        : null,
    [shouldFetch, sessionId, normalizedFrom, normalizedTo],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<RetailWarehouseResponse>(
      swrKey,
      () =>
        retailWarehouseService.getRetailWarehouse({
          from: normalizedFrom,
          to: normalizedTo,
          refresh: false,
        }),
      {
        revalidateOnFocus: false,
        dedupingInterval: 30_000,
        shouldRetryOnError: false,
      },
    );

  const refreshRetailWarehouse = useCallback(async () => {
    if (!swrKey) {
      return undefined;
    }
    return mutate(
      () =>
        retailWarehouseService.getRetailWarehouse({
          from: normalizedFrom,
          to: normalizedTo,
          refresh: true,
        }),
      { revalidate: false },
    );
  }, [mutate, swrKey, normalizedFrom, normalizedTo]);

  return {
    data,
    error,
    isInvalidRange,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshRetailWarehouse,
  };
}

export function useRetailHistory(
  idVt: string | null,
  filter: RetailHistoryFilter,
) {
  const { status, sessionId } = useAuth();
  const normalizedFilter = useMemo<RetailHistoryFilter>(
    () => ({
      from: filter.from?.trim() || undefined,
      to: filter.to?.trim() || undefined,
      department: filter.department?.trim() || undefined,
    }),
    [filter.from, filter.to, filter.department],
  );
  const isInvalidRange = Boolean(
    normalizedFilter.from &&
      normalizedFilter.to &&
      normalizedFilter.from > normalizedFilter.to,
  );
  const shouldFetch =
    status === 'authenticated' &&
    Boolean(sessionId) &&
    Boolean(idVt) &&
    !isInvalidRange;

  const swrKey = useMemo(
    () =>
      shouldFetch && idVt
        ? ([
            'retail-warehouse/history',
            sessionId,
            idVt,
            normalizedFilter.from ?? '',
            normalizedFilter.to ?? '',
            normalizedFilter.department ?? '',
          ] as const)
        : null,
    [shouldFetch, sessionId, idVt, normalizedFilter],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<RetailHistoryResponse>(
      swrKey,
      () =>
        retailWarehouseService.getRetailHistory(idVt as string, {
          ...normalizedFilter,
          refresh: false,
        }),
      {
        revalidateOnFocus: false,
        dedupingInterval: 30_000,
        shouldRetryOnError: false,
      },
    );

  const refreshHistory = useCallback(async () => {
    if (!swrKey || !idVt) {
      return undefined;
    }
    return mutate(
      () =>
        retailWarehouseService.getRetailHistory(idVt, {
          ...normalizedFilter,
          refresh: true,
        }),
      { revalidate: false },
    );
  }, [mutate, swrKey, idVt, normalizedFilter]);

  return {
    data,
    error,
    isInvalidRange,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshHistory,
  };
}
