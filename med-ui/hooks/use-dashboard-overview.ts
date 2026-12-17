'use client';

import { useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import { useOptionalAuth } from '@/lib/auth/auth-context';
import { dashboardService } from '@/services/dashboard.service';
import type { DashboardOverviewResponse } from '@/services/types';

const DASHBOARD_SWR_OPTIONS = {
  revalidateOnFocus: false,
  dedupingInterval: 30_000,
  shouldRetryOnError: false,
  keepPreviousData: true,
} as const;

function normalizeDateRange(range: { from?: string; to?: string }) {
  const from = range.from?.trim() || undefined;
  const to = range.to?.trim() || undefined;
  const isInvalidRange = Boolean(from && to && from > to);
  return { from, to, isInvalidRange };
}

export function useDashboardOverview(
  range: { from?: string; to?: string } = {},
) {
  const auth = useOptionalAuth();
  const authStatus = auth?.status;
  const sessionId = auth?.sessionId ?? null;
  const [hasRequested, setHasRequested] = useState(false);

  const {
    from: normalizedFrom,
    to: normalizedTo,
    isInvalidRange,
  } = normalizeDateRange(range);

  const isAuthenticated =
    authStatus === 'authenticated' && Boolean(sessionId) && !isInvalidRange;

  const swrKey = useMemo(
    () =>
      isAuthenticated && sessionId
        ? ([
            'dashboard-overview',
            sessionId,
            normalizedFrom ?? '',
            normalizedTo ?? '',
          ] as const)
        : null,
    [isAuthenticated, sessionId, normalizedFrom, normalizedTo],
  );

  const fetcher = useMemo(
    () =>
      hasRequested
        ? () =>
            dashboardService.getOverview({
              from: normalizedFrom,
              to: normalizedTo,
              refresh: false,
            })
        : null,
    [hasRequested, normalizedFrom, normalizedTo],
  );

  const { data, error, isLoading, isValidating, mutate } =
    useSWR<DashboardOverviewResponse>(swrKey, fetcher, DASHBOARD_SWR_OPTIONS);

  const loadOverview = useCallback(async () => {
    setHasRequested(true);
    if (!swrKey) {
      return undefined;
    }
    return mutate(
      () =>
        dashboardService.getOverview({
          from: normalizedFrom,
          to: normalizedTo,
          refresh: false,
        }),
      { revalidate: false },
    );
  }, [mutate, swrKey, normalizedFrom, normalizedTo]);

  const refreshOverview = useCallback(async () => {
    setHasRequested(true);
    if (!swrKey) {
      return undefined;
    }
    return mutate(
      () =>
        dashboardService.getOverview({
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
    hasRequested,
    isLoading: hasRequested && Boolean(swrKey) ? isLoading : false,
    isValidating,
    loadOverview,
    refreshOverview,
  };
}
