import type { Queue } from "bullmq";
import {
  createServiceUnavailableError,
  isAppError,
} from "../errors/app-error.js";
import {
  getTakedownQueue,
  TAKEDOWN_JOB_NAME,
} from "../infra/queue.js";
import type {
  EnqueueTakedownResult,
  TakedownJobPayload,
} from "../types/takedown-job.types.js";
import { buildTakedownJobId } from "../utils/takedown-job-id.js";
import { isInFlightJobState } from "../utils/takedown-job-states.js";

export interface TakedownQueueService {
  enqueue(payload: TakedownJobPayload): Promise<EnqueueTakedownResult>;
}

function existingJobResult(jobId: string): EnqueueTakedownResult {
  return {
    jobId,
    status: "existing",
    deduplicated: true,
  };
}

function queuedJobResult(jobId: string): EnqueueTakedownResult {
  return {
    jobId,
    status: "queued",
    deduplicated: false,
  };
}

async function resolveInFlightJob(
  queue: Queue<TakedownJobPayload>,
  jobId: string,
): Promise<EnqueueTakedownResult | null> {
  const existing = await queue.getJob(jobId);

  if (!existing) {
    return null;
  }

  const state = await existing.getState();

  if (isInFlightJobState(state)) {
    return existingJobResult(jobId);
  }

  await existing.remove();
  return null;
}

function isDuplicateJobError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.toLowerCase().includes("job") &&
    error.message.toLowerCase().includes("exist")
  );
}

export function createTakedownQueueService(
  queue: Queue<TakedownJobPayload> = getTakedownQueue(),
): TakedownQueueService {
  return {
    async enqueue(payload: TakedownJobPayload): Promise<EnqueueTakedownResult> {
      const jobId = buildTakedownJobId(payload.tenantId, payload.adId);

      try {
        const inFlight = await resolveInFlightJob(queue, jobId);
        if (inFlight) {
          return inFlight;
        }

        const job = await queue.add(TAKEDOWN_JOB_NAME, payload, { jobId });

        if (job.id === undefined) {
          throw createServiceUnavailableError("Failed to create takedown job");
        }

        return queuedJobResult(job.id);
      } catch (error) {
        if (isAppError(error)) {
          throw error;
        }

        if (isDuplicateJobError(error)) {
          const deduped = await resolveInFlightJob(queue, jobId);
          if (deduped) {
            return deduped;
          }
        }

        throw createServiceUnavailableError("Queue is unavailable", error);
      }
    },
  };
}
