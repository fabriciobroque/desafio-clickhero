import { Worker, type WorkerOptions } from "bullmq";
import { processTakedownJob } from "../services/takedown.processor.js";
import type {
  TakedownJobPayload,
  TakedownJobResult,
} from "../types/takedown-job.types.js";
import { getRedisConnection } from "./redis.js";
import { TAKEDOWN_QUEUE_NAME } from "./queue.js";

let takedownWorker: Worker<TakedownJobPayload, TakedownJobResult> | null = null;

export function createTakedownWorker(
  options?: Omit<WorkerOptions, "connection">,
): Worker<TakedownJobPayload, TakedownJobResult> {
  takedownWorker ??= new Worker<TakedownJobPayload, TakedownJobResult>(
    TAKEDOWN_QUEUE_NAME,
    processTakedownJob,
    {
      connection: getRedisConnection(),
      ...options,
    },
  );

  return takedownWorker;
}

export function getTakedownWorker(): Worker<
  TakedownJobPayload,
  TakedownJobResult
> | null {
  return takedownWorker;
}

export async function closeTakedownWorker(): Promise<void> {
  if (takedownWorker) {
    await takedownWorker.close();
    takedownWorker = null;
  }
}
