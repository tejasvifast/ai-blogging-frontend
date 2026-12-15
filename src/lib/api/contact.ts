import { apiClient, unwrap } from "./client";
import type { ApiSuccess } from "@/types";

export interface ContactMessageInput {
  name: string;
  email: string;
  subject?: string;
  message: string;
  /** Honeypot — must stay empty for real visitors. */
  website?: string;
}

export const contactApi = {
  send: (input: ContactMessageInput) =>
    unwrap<{ message: string }>(apiClient.post<ApiSuccess<{ message: string }>>("/contact", input)),
};
