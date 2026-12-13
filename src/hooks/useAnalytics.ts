"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { analyticsApi } from "@/lib/api/analytics";
import { queryKeys } from "@/lib/query-keys";
import type { GaRange } from "@/types";

/** Google Analytics traffic overview for the admin panel. */
export function useGaOverview(range: GaRange) {
  return useQuery({
    queryKey: queryKeys.analytics.ga(range),
    queryFn: () => analyticsApi.ga(range),
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}
