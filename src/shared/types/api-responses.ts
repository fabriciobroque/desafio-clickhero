import type { JobDetailResponse } from "./job-status.types.js";
import type { WebhookJobStatus } from "./takedown-job.types.js";
import type { ValidationFieldError } from "../utils/zod-errors.js";

export type { JobDetailResponse };

export type HealthResponse = {
  status: "ok";
  uptime: number;
  timestamp: string;
};

export type ErrorResponse = {
  error: string;
  message: string;
  details?: ValidationFieldError[];
};

export type WebhookViolationAcceptedResponse = {
  jobId: string;
  status: WebhookJobStatus;
  deduplicated: boolean;
};
