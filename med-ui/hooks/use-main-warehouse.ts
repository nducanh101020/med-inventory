'use client';

import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { useAuth } from '@/lib/auth/auth-context';
import { mainWarehouseService } from '@/services/main-warehouse.service';
import type {
  MainDepartmentUsageResponse,
  MainHistoryFilter,
  MainHistoryResponse,
  MainMonthlyDepartmentReportResponse,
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

  const normalizedFilter = useMemo<MainHistoryFilter>(
    () => ({
      from: filter.from?.trim() || undefined,
      to: filter.to?.trim() || undefined,
      department: filter.department?.trim() || undefined,
    }),
    [filter.from, filter.to, filter.department],
  );

  const swrKey = useMemo(
    () =>
      shouldFetch && maVt
        ? ([
            'main-warehouse/history',
            sessionId,
            maVt,
            normalizedFilter.from ?? '',
            normalizedFilter.to ?? '',
            normalizedFilter.department ?? '',
          ] as const)
        : null,
    [shouldFetch, sessionId, maVt, normalizedFilter],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<MainHistoryResponse>(
      swrKey,
      () =>
        mainWarehouseService.getMainHistory(maVt as string, {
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
    if (!swrKey || !maVt) {
      return undefined;
    }
    return mutate(
      () =>
        mainWarehouseService.getMainHistory(maVt, {
          ...normalizedFilter,
          refresh: true,
        }),
      { revalidate: false },
    );
  }, [mutate, swrKey, maVt, normalizedFilter]);

  return {
    data,
    error,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshHistory,
  };
}

export function useMainDepartmentUsage(enabled = true) {
  const { status, sessionId } = useAuth();
  const shouldFetch =
    enabled && status === 'authenticated' && Boolean(sessionId);

  const swrKey = useMemo(
    () =>
      shouldFetch
        ? (['main-warehouse/department-usage', sessionId] as const)
        : null,
    [shouldFetch, sessionId],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<MainDepartmentUsageResponse>(
      swrKey,
      () => mainWarehouseService.getDepartmentUsage(false),
      {
        revalidateOnFocus: false,
        dedupingInterval: 30_000,
        shouldRetryOnError: false,
      },
    );

  const refreshDepartmentUsage = useCallback(async () => {
    if (!swrKey) {
      return undefined;
    }
    return mutate(() => mainWarehouseService.getDepartmentUsage(true), {
      revalidate: false,
    });
  }, [mutate, swrKey]);

  return {
    data,
    error,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshDepartmentUsage,
  };
}

export function useMainMonthlyDepartmentReport(
  month?: string,
  enabled = true,
) {
  const { status, sessionId } = useAuth();
  const shouldFetch =
    enabled && status === 'authenticated' && Boolean(sessionId);
  const normalizedMonth = month?.trim() || '';

  const swrKey = useMemo(
    () =>
      shouldFetch
        ? ([
            'main-warehouse/monthly-department-report',
            sessionId,
            normalizedMonth,
          ] as const)
        : null,
    [shouldFetch, sessionId, normalizedMonth],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<MainMonthlyDepartmentReportResponse>(
      swrKey,
      () =>
        mainWarehouseService.getMonthlyDepartmentReport({
          month: normalizedMonth || undefined,
          refresh: false,
        }),
      {
        revalidateOnFocus: false,
        dedupingInterval: 30_000,
        shouldRetryOnError: false,
      },
    );

  const refreshMonthlyReport = useCallback(async () => {
    if (!swrKey) {
      return undefined;
    }
    return mutate(
      () =>
        mainWarehouseService.getMonthlyDepartmentReport({
          month: normalizedMonth || undefined,
          refresh: true,
        }),
      { revalidate: false },
    );
  }, [mutate, swrKey, normalizedMonth]);

  return {
    data,
    error,
    isLoading: shouldFetch ? isLoading : false,
    isValidating,
    refreshMonthlyReport,
  };
}
