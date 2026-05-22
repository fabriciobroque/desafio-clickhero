import type { Queue } from "bullmq";
import { describe, expect, it, vi } from "vitest";
import { createTakedownQueueService } from "../../src/shared/services/takedown-queue.service.js";
import type { TakedownJobPayload } from "../../src/shared/types/takedown-job.types.js";
import { buildTakedownJobId } from "../../src/shared/utils/takedown-job-id.js";
import { validViolationPayload } from "../helpers/fixtures.js";

const payload: TakedownJobPayload = validViolationPayload;
const jobId = buildTakedownJobId(payload.tenantId, payload.adId);

function createMockJob(state: string) {
  return {
    getState: vi.fn().mockResolvedValue(state),
    remove: vi.fn().mockResolvedValue(undefined),
  };
}

type MockQueue = Queue<TakedownJobPayload> & {
  getJobMock: ReturnType<typeof vi.fn>;
  addMock: ReturnType<typeof vi.fn>;
};

function createMockQueue(options: {
  existingJob?: ReturnType<typeof createMockJob> | null;
  addError?: Error;
  getJobMock?: ReturnType<typeof vi.fn>;
}): MockQueue {
  const getJobMock =
    options.getJobMock ??
    vi.fn().mockResolvedValue(options.existingJob ?? null);
  const addMock = options.addError
    ? vi.fn().mockRejectedValue(options.addError)
    : vi.fn().mockResolvedValue({ id: jobId });

  return {
    getJob: getJobMock,
    add: addMock,
    getJobMock,
    addMock,
  } as unknown as MockQueue;
}

/** Casos de borda do serviço de fila (complementa takedown-idempotency.test.ts). */
describe("createTakedownQueueService", () => {
  it("re-queues after terminal state by removing old job", async () => {
    const existingJob = createMockJob("completed");
    const queue = createMockQueue({ existingJob });
    const service = createTakedownQueueService(queue);

    const result = await service.enqueue(payload);

    expect(result.status).toBe("queued");
    expect(result.deduplicated).toBe(false);
    expect(existingJob.remove).toHaveBeenCalled();
    expect(queue.addMock).toHaveBeenCalled();
  });

  it("returns existing job on duplicate add race", async () => {
    const existingJob = createMockJob("waiting");
    const getJobMock = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existingJob);
    const queue = createMockQueue({
      addError: new Error("Job already exists"),
      getJobMock,
    });
    const service = createTakedownQueueService(queue);

    const result = await service.enqueue(payload);

    expect(result).toEqual({
      jobId,
      status: "existing",
      deduplicated: true,
    });
  });

  it("throws SERVICE_UNAVAILABLE when queue add fails", async () => {
    const queue = createMockQueue({
      addError: new Error("connection refused"),
    });
    const service = createTakedownQueueService(queue);

    await expect(service.enqueue(payload)).rejects.toMatchObject({
      code: "SERVICE_UNAVAILABLE",
    });
  });
});
