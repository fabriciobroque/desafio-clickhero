import type { JobDetailResponse } from "../../src/shared/types/api-responses.js";
import type { EnqueueTakedownResult } from "../../src/shared/types/takedown-job.types.js";
import type { ViolationWebhookPayload } from "../../src/shared/types/violation.types.js";

export const validViolationPayload: ViolationWebhookPayload = {
  adId: "ad-123",
  tenantId: "tenant-456",
  violationType: "BRAND_VIOLATION",
  severity: "HIGH",
  detectedAt: "2026-05-22T10:00:00.000Z",
};

export const deterministicJobId = "takedown:tenant-456:ad-123";

export const queuedEnqueueResult: EnqueueTakedownResult = {
  jobId: deterministicJobId,
  status: "queued",
  deduplicated: false,
};

export const existingEnqueueResult: EnqueueTakedownResult = {
  jobId: deterministicJobId,
  status: "existing",
  deduplicated: true,
};

export const completedJobDetail: JobDetailResponse = {
  jobId: deterministicJobId,
  status: "completed",
  attempts: 1,
  result: {
    externalStatus: 200,
    processedAt: "2026-05-22T12:00:00.000Z",
  },
  error: null,
};
