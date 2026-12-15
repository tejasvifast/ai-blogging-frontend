import { apiClient, unwrap } from "./client";
import type { ApiSuccess, AudienceInsights, GaOverview, GaRange } from "@/types";

export const analyticsApi = {
  /** Website traffic from Google Analytics (cached ~10 min on the backend). */
  ga: (range: GaRange) =>
    unwrap<GaOverview>(
      apiClient.get<ApiSuccess<GaOverview>>("/admin/analytics/ga", { params: { range } }),
    ),

  /** Posts, categories and searches that bring US/UK readers (cached ~1 h on the backend). */
  audience: () =>
    unwrap<AudienceInsights>(
      apiClient.get<ApiSuccess<AudienceInsights>>("/admin/analytics/audience"),
    ),
};
