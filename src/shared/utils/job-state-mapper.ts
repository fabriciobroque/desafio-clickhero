import type { JobDetailStatus } from "../types/job-status.types.js";

/** Mapeia estados BullMQ para o contrato público da API. */
export function mapBullMQStateToJobStatus(state: string): JobDetailStatus {
  switch (state) {
    case "waiting":
    case "prioritized":
    case "waiting-children":
      return "waiting";
    case "active":
      return "active";
    case "completed":
      return "completed";
    case "failed":
      return "failed";
    case "delayed":
      return "delayed";
    case "paused":
      return "paused";
    default:
      return "unknown";
  }
}
