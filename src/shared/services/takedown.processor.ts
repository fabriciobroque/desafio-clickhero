import type { Job } from "bullmq";
import { TakedownExternalError } from "../errors/takedown-external.error.js";
import { executeExternalTakedown } from "./takedown-external.client.js";
import type {
  TakedownJobPayload,
  TakedownJobResult,
} from "../types/takedown-job.types.js";

function logFailure(
  job: Job<TakedownJobPayload, TakedownJobResult>,
  error: unknown,
): void {
  const attempt = job.attemptsMade + 1;
  const base = `[takedown] failed job=${job.id ?? "unknown"} tenant=${job.data.tenantId} ad=${job.data.adId} attempt=${String(attempt)}`;

  if (error instanceof TakedownExternalError) {
    const status =
      error.httpStatus !== undefined ? String(error.httpStatus) : "n/a";
    console.error(`${base} reason=${error.reason} httpStatus=${status}`);
    return;
  }

  const message = error instanceof Error ? error.message : "unknown";
  console.error(`${base} reason=unexpected message=${message}`);
}

export async function processTakedownJob(
  job: Job<TakedownJobPayload, TakedownJobResult>,
): Promise<TakedownJobResult> {
  const attempt = job.attemptsMade + 1;

  console.log(
    `[takedown] processing job=${job.id ?? "unknown"} tenant=${job.data.tenantId} ad=${job.data.adId} attempt=${String(attempt)}`,
  );

  try {
    const result = await executeExternalTakedown();

    console.log(
      `[takedown] completed job=${job.id ?? "unknown"} externalStatus=${String(result.externalStatus)}`,
    );

    return result;
  } catch (error) {
    logFailure(job, error);
    throw error;
  }
}
