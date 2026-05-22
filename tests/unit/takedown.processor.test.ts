import type { Job } from "bullmq";
import { describe, expect, it, vi } from "vitest";
import { TakedownExternalError } from "../../src/shared/errors/takedown-external.error.js";
import * as externalClient from "../../src/shared/services/takedown-external.client.js";
import type {
  TakedownJobPayload,
  TakedownJobResult,
} from "../../src/shared/types/takedown-job.types.js";
import { processTakedownJob } from "../../src/shared/services/takedown.processor.js";

const payload: TakedownJobPayload = {
  adId: "ad-1",
  tenantId: "tenant-1",
  violationType: "BRAND_VIOLATION",
  severity: "HIGH",
  detectedAt: "2026-05-22T10:00:00.000Z",
};

function createJob(
  overrides: Partial<Job<TakedownJobPayload, TakedownJobResult>> = {},
): Job<TakedownJobPayload, TakedownJobResult> {
  return {
    id: "takedown:tenant-1:ad-1",
    data: payload,
    attemptsMade: 0,
    ...overrides,
  } as Job<TakedownJobPayload, TakedownJobResult>;
}

describe("processTakedownJob", () => {
  it("returns job result when external call succeeds", async () => {
    const expected: TakedownJobResult = {
      externalStatus: 200,
      processedAt: "2026-05-22T12:00:00.000Z",
    };

    vi.spyOn(externalClient, "executeExternalTakedown").mockResolvedValue(
      expected,
    );

    const result = await processTakedownJob(createJob());

    expect(result).toEqual(expected);
  });

  it("rethrows external errors for BullMQ retry", async () => {
    const error = new TakedownExternalError("timeout", { reason: "timeout" });

    vi.spyOn(externalClient, "executeExternalTakedown").mockRejectedValue(error);

    await expect(processTakedownJob(createJob())).rejects.toBe(error);
  });
});
