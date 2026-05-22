import type { Queue } from "bullmq";
import { getTakedownQueue } from "../infra/queue.js";
import type { JobDetailResponse } from "../types/job-status.types.js";
import type {
  TakedownJobPayload,
  TakedownJobResult,
} from "../types/takedown-job.types.js";
import { mapBullMQStateToJobStatus } from "../utils/job-state-mapper.js";

export interface JobQueryService {
  getById(jobId: string): Promise<JobDetailResponse | null>;
}

function toJobResult(returnvalue: unknown): TakedownJobResult | null {
  if (
    typeof returnvalue === "object" &&
    returnvalue !== null &&
    "externalStatus" in returnvalue &&
    "processedAt" in returnvalue &&
    typeof (returnvalue as TakedownJobResult).externalStatus === "number" &&
    typeof (returnvalue as TakedownJobResult).processedAt === "string"
  ) {
    return returnvalue as TakedownJobResult;
  }

  return null;
}

export function createJobQueryService(
  queue: Queue<TakedownJobPayload> = getTakedownQueue(),
): JobQueryService {
  return {
    async getById(jobId: string): Promise<JobDetailResponse | null> {
      const job = await queue.getJob(jobId);

      if (!job) {
        return null;
      }

      const state = await job.getState();

      return {
        jobId: job.id !== undefined ? job.id : jobId,
        status: mapBullMQStateToJobStatus(state),
        attempts: job.attemptsMade,
        result: toJobResult(job.returnvalue),
        error: job.failedReason || null,
      };
    },
  };
}
