import { apiClient, unwrap } from "./client";
import type { ApiSuccess, GaOverview, GaRange } from "@/types";

export const analyticsApi = {
  /** Website traffic from Google Analytics (cached ~10 min on the backend). */
  ga: (range: GaRange) =>
    unwrap<GaOverview>(
      apiClient.get<ApiSuccess<GaOverview>>("/admin/analytics/ga", { params: { range } }),
    ),
};
