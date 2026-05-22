import type { TakedownJobResult } from "./takedown-job.types.js";

export type JobDetailStatus =
  | "waiting"
  | "active"
  | "completed"
  | "failed"
  | "delayed"
  | "paused"
  | "unknown";

export type JobDetailResponse = {
  jobId: string;
  status: JobDetailStatus;
  attempts: number;
  result: TakedownJobResult | null;
  error: string | null;
};
