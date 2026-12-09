import { apiClient, unwrap } from "./client";
import type {
  ApiSuccess,
  CampaignItem,
  CreateCampaignInput,
  ScheduleCampaignInput,
  TopicCampaign,
  UpdateCampaignItemInput,
} from "@/types";

/** Regenerating one idea runs research inline — web search can take ~a minute. */
const RESEARCH_TIMEOUT_MS = 120_000;

/**
 * Topic campaigns:
 *   1. POST /admin/campaigns → 202 { id } (research runs in the worker)
 *   2. poll GET /admin/campaigns/:id until status leaves RESEARCHING
 *   3. edit ideas, then POST /admin/campaigns/:id/schedule
 */
export const campaignsApi = {
  list: () => unwrap<TopicCampaign[]>(apiClient.get<ApiSuccess<TopicCampaign[]>>("/admin/campaigns")),

  get: (id: string) =>
    unwrap<TopicCampaign>(apiClient.get<ApiSuccess<TopicCampaign>>(`/admin/campaigns/${id}`)),

  create: (input: CreateCampaignInput) =>
    unwrap<{ id: string; status: string }>(
      apiClient.post<ApiSuccess<{ id: string; status: string }>>("/admin/campaigns", input),
    ),

  updateItem: (id: string, itemId: string, input: UpdateCampaignItemInput) =>
    unwrap<CampaignItem>(
      apiClient.patch<ApiSuccess<CampaignItem>>(`/admin/campaigns/${id}/items/${itemId}`, input),
    ),

  deleteItem: (id: string, itemId: string) =>
    apiClient.delete(`/admin/campaigns/${id}/items/${itemId}`).then(() => undefined),

  regenerateItem: (id: string, itemId: string) =>
    unwrap<CampaignItem>(
      apiClient.post<ApiSuccess<CampaignItem>>(
        `/admin/campaigns/${id}/items/${itemId}/regenerate`,
        undefined,
        { timeout: RESEARCH_TIMEOUT_MS },
      ),
    ),

  schedule: (id: string, input: ScheduleCampaignInput) =>
    unwrap<TopicCampaign>(
      apiClient.post<ApiSuccess<TopicCampaign>>(`/admin/campaigns/${id}/schedule`, input),
    ),

  cancel: (id: string) =>
    unwrap<TopicCampaign>(apiClient.post<ApiSuccess<TopicCampaign>>(`/admin/campaigns/${id}/cancel`)),

  remove: (id: string) => apiClient.delete(`/admin/campaigns/${id}`).then(() => undefined),
};
