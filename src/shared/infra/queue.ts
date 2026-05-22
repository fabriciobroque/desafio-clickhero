import { Queue, type JobsOptions } from "bullmq";
import type { TakedownJobPayload } from "../types/takedown-job.types.js";
import { getRedisConnection } from "./redis.js";

export const TAKEDOWN_QUEUE_NAME = "takedown";

export const TAKEDOWN_JOB_NAME = "takedown";

export const TAKEDOWN_DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: {
    type: "exponential",
    delay: 2000,
  },
  removeOnComplete: {
    count: 1000,
  },
  removeOnFail: {
    count: 5000,
  },
};

let takedownQueue: Queue<TakedownJobPayload> | null = null;

export function getTakedownQueue(): Queue<TakedownJobPayload> {
  takedownQueue ??= new Queue<TakedownJobPayload>(TAKEDOWN_QUEUE_NAME, {
    connection: getRedisConnection(),
    defaultJobOptions: TAKEDOWN_DEFAULT_JOB_OPTIONS,
  });

  return takedownQueue;
}

export async function closeTakedownQueue(): Promise<void> {
  if (takedownQueue) {
    await takedownQueue.close();
    takedownQueue = null;
  }
}
