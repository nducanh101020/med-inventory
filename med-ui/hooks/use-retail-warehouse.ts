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

const RETAIL_SWR_OPTIONS = {
  revalidateOnFocus: false,
  dedupingInterval: 30_000,
  shouldRetryOnError: false,
  keepPreviousData: true,
} as const;

/** Trims YYYY-MM-DD bounds and flags inverted ranges so SWR pauses fetches cleanly. */
function normalizeDateRange(range: { from?: string; to?: string }) {
  const from = range.from?.trim() || undefined;
  const to = range.to?.trim() || undefined;
  const isInvalidRange = Boolean(from && to && from > to);
  return { from, to, isInvalidRange };
}

export function useRetailWarehouse(range: { from?: string; to?: string }) {
  const { status, sessionId } = useAuth();
  const {
    from: normalizedFrom,
    to: normalizedTo,
    isInvalidRange,
  } = normalizeDateRange(range);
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
      RETAIL_SWR_OPTIONS,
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
  const normalizedIdVt = idVt?.trim() || null;
  const normalizedRange = normalizeDateRange(filter);
  const normalizedDepartment = filter.department?.trim() || undefined;
  const normalizedFilter = useMemo<RetailHistoryFilter>(
    () => ({
      from: normalizedRange.from,
      to: normalizedRange.to,
      department: normalizedDepartment,
    }),
    [normalizedRange.from, normalizedRange.to, normalizedDepartment],
  );
  const isInvalidRange = normalizedRange.isInvalidRange;
  const shouldFetch =
    status === 'authenticated' &&
    Boolean(sessionId) &&
    Boolean(normalizedIdVt) &&
    !isInvalidRange;

  const swrKey = useMemo(
    () =>
      shouldFetch && normalizedIdVt
        ? ([
            'retail-warehouse/history',
            sessionId,
            normalizedIdVt,
            normalizedFilter.from ?? '',
            normalizedFilter.to ?? '',
            normalizedFilter.department ?? '',
          ] as const)
        : null,
    [shouldFetch, sessionId, normalizedIdVt, normalizedFilter],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<RetailHistoryResponse>(
      swrKey,
      () =>
        retailWarehouseService.getRetailHistory(normalizedIdVt as string, {
          ...normalizedFilter,
          refresh: false,
        }),
      RETAIL_SWR_OPTIONS,
    );

  const refreshHistory = useCallback(async () => {
    if (!swrKey || !normalizedIdVt) {
      return undefined;
    }
    return mutate(
      () =>
        retailWarehouseService.getRetailHistory(normalizedIdVt, {
          ...normalizedFilter,
          refresh: true,
        }),
      { revalidate: false },
    );
  }, [mutate, swrKey, normalizedIdVt, normalizedFilter]);

  return {
    data,
    error,
    isInvalidRange,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshHistory,
  };
}
