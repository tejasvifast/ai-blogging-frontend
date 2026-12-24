"use client";

import { useQuery } from "@tanstack/react-query";
import { activityApi } from "@/lib/api/activity";
import { queryKeys } from "@/lib/query-keys";

/** Refreshes every 10 s (and when the tab regains focus) so the page stays live. */
export const ACTIVITY_REFRESH_MS = 10_000;

export function useServerActivity() {
  return useQuery({
    queryKey: queryKeys.activity.all,
    queryFn: () => activityApi.get(),
    refetchInterval: ACTIVITY_REFRESH_MS,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
}
