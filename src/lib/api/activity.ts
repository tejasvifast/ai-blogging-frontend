import { apiClient, unwrap } from "./client";
import type { ApiSuccess, ServerActivity } from "@/types";

/** Admin → Server activity (ADMIN only): jobs, today's articles, publishing queue, worker log. */
export const activityApi = {
  get: () => unwrap<ServerActivity>(apiClient.get<ApiSuccess<ServerActivity>>("/admin/activity")),
};
