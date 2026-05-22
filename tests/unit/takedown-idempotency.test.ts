import type { Queue } from "bullmq";
import { describe, expect, it, vi } from "vitest";
import { createTakedownQueueService } from "../../src/shared/services/takedown-queue.service.js";
import { TAKEDOWN_JOB_NAME } from "../../src/shared/infra/queue.js";
import type { TakedownJobPayload } from "../../src/shared/types/takedown-job.types.js";
import { buildTakedownJobId } from "../../src/shared/utils/takedown-job-id.js";
import { validViolationPayload } from "../helpers/fixtures.js";

const payload: TakedownJobPayload = validViolationPayload;
const jobId = buildTakedownJobId(payload.tenantId, payload.adId);

function createInFlightJob(state: string) {
  return {
    id: jobId,
    getState: vi.fn().mockResolvedValue(state),
    remove: vi.fn(),
  };
}

/**
 * Idempotência real (BullMQ + jobId determinístico) — teste unitário com Queue mockada
 * para não depender de Redis nos testes automatizados.
 */
describe("Takedown idempotency (unit)", () => {
  it("does not call queue.add when an in-flight job already exists", async () => {
    const existingJob = createInFlightJob("waiting");
    const getJobMock = vi.fn().mockResolvedValue(existingJob);
    const addMock = vi.fn();

    const queue = {
      getJob: getJobMock,
      add: addMock,
    } as unknown as Queue<TakedownJobPayload>;

    const service = createTakedownQueueService(queue);
    const result = await service.enqueue(payload);

    expect(result).toEqual({
      jobId,
      status: "existing",
      deduplicated: true,
    });
    expect(getJobMock).toHaveBeenCalledWith(jobId);
    expect(addMock).not.toHaveBeenCalled();
  });

  it("uses deterministic jobId when enqueueing a new job", async () => {
    const getJobMock = vi.fn().mockResolvedValue(null);
    const addMock = vi.fn().mockResolvedValue({ id: jobId });

    const queue = {
      getJob: getJobMock,
      add: addMock,
    } as unknown as Queue<TakedownJobPayload>;

    const service = createTakedownQueueService(queue);
    await service.enqueue(payload);

    expect(addMock).toHaveBeenCalledWith(TAKEDOWN_JOB_NAME, payload, { jobId });
  });
});
