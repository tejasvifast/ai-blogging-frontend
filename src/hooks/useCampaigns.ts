"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { campaignsApi } from "@/lib/api/campaigns";
import { queryKeys } from "@/lib/query-keys";
import type { CreateCampaignInput, ScheduleCampaignInput, UpdateCampaignItemInput } from "@/types";

export function useCampaigns() {
  return useQuery({ queryKey: queryKeys.campaigns.all, queryFn: () => campaignsApi.list() });
}

/**
 * One campaign with its items. Polls fast while research runs and slowly while
 * posts are being generated/published, so statuses update on their own.
 */
export function useCampaign(id: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.campaigns.byId(id ?? ""),
    queryFn: () => campaignsApi.get(id as string),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "RESEARCHING") return 2000;
      if (status === "SCHEDULED") return 30_000;
      return false;
    },
  });
}

/** Invalidate both the list and the single campaign after a write. */
function useInvalidate() {
  const qc = useQueryClient();
  return (id?: string) => {
    void qc.invalidateQueries({ queryKey: queryKeys.campaigns.all });
    if (id) void qc.invalidateQueries({ queryKey: queryKeys.campaigns.byId(id) });
  };
}

export function useCreateCampaign() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: CreateCampaignInput) => campaignsApi.create(input),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateCampaignItem(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ itemId, input }: { itemId: string; input: UpdateCampaignItemInput }) =>
      campaignsApi.updateItem(id, itemId, input),
    onSuccess: () => invalidate(id),
  });
}

export function useDeleteCampaignItem(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (itemId: string) => campaignsApi.deleteItem(id, itemId),
    onSuccess: () => invalidate(id),
  });
}

export function useRegenerateCampaignItem(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (itemId: string) => campaignsApi.regenerateItem(id, itemId),
    onSuccess: () => invalidate(id),
  });
}

export function useScheduleCampaign(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: ScheduleCampaignInput) => campaignsApi.schedule(id, input),
    onSuccess: () => invalidate(id),
  });
}

export function useCancelCampaign(id: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: () => campaignsApi.cancel(id),
    onSuccess: () => invalidate(id),
  });
}
