import { env } from "../config/env.js";
import { TakedownExternalError } from "../errors/takedown-external.error.js";
import type { TakedownJobResult } from "../types/takedown-job.types.js";

export const TAKEDOWN_EXTERNAL_POST_URL =
  "https://jsonplaceholder.typicode.com/posts/1";

function isAbortError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  );
}

export async function executeExternalTakedown(
  timeoutMs: number = env.TAKEDOWN_HTTP_TIMEOUT_MS,
): Promise<TakedownJobResult> {
  try {
    const response = await fetch(TAKEDOWN_EXTERNAL_POST_URL, {
      method: "GET",
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (response.ok) {
      return {
        externalStatus: response.status,
        processedAt: new Date().toISOString(),
      };
    }

    throw new TakedownExternalError(
      `External takedown failed with HTTP ${String(response.status)}`,
      {
        reason: "http_error",
        httpStatus: response.status,
      },
    );
  } catch (error) {
    if (error instanceof TakedownExternalError) {
      throw error;
    }

    if (isAbortError(error)) {
      throw new TakedownExternalError("External takedown request timed out", {
        reason: "timeout",
      });
    }

    const message =
      error instanceof Error ? error.message : "Unknown network error";

    throw new TakedownExternalError(
      `External takedown network error: ${message}`,
      { reason: "network" },
    );
  }
}
