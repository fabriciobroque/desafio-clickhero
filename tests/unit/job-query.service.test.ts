import type { Queue } from "bullmq";
import { describe, expect, it, vi } from "vitest";
import { createJobQueryService } from "../../src/shared/services/job-query.service.js";
import type { TakedownJobPayload } from "../../src/shared/types/takedown-job.types.js";

function createMockJob(options: {
  id: string;
  state: string;
  attemptsMade: number;
  returnvalue?: unknown;
  failedReason?: string;
}) {
  return {
    id: options.id,
    attemptsMade: options.attemptsMade,
    returnvalue: options.returnvalue,
    failedReason: options.failedReason,
    getState: vi.fn().mockResolvedValue(options.state),
  };
}

describe("createJobQueryService", () => {
  it("returns null when job does not exist", async () => {
    const getJobMock = vi.fn().mockResolvedValue(null);
    const queue = { getJob: getJobMock } as unknown as Queue<TakedownJobPayload>;
    const service = createJobQueryService(queue);

    const result = await service.getById("missing-job");

    expect(result).toBeNull();
    expect(getJobMock).toHaveBeenCalledWith("missing-job");
  });

  it("returns job details when job exists", async () => {
    const mockJob = createMockJob({
      id: "takedown:tenant-1:ad-1",
      state: "completed",
      attemptsMade: 1,
      returnvalue: {
        externalStatus: 200,
        processedAt: "2026-05-22T12:00:00.000Z",
      },
    });

    const queue = {
      getJob: vi.fn().mockResolvedValue(mockJob),
    } as unknown as Queue<TakedownJobPayload>;
    const service = createJobQueryService(queue);

    const result = await service.getById("takedown:tenant-1:ad-1");

    expect(result).toEqual({
      jobId: "takedown:tenant-1:ad-1",
      status: "completed",
      attempts: 1,
      result: {
        externalStatus: 200,
        processedAt: "2026-05-22T12:00:00.000Z",
      },
      error: null,
    });
    expect(mockJob.getState).toHaveBeenCalled();
  });

  it("maps failed job with failedReason", async () => {
    const mockJob = createMockJob({
      id: "job-1",
      state: "failed",
      attemptsMade: 3,
      failedReason: "External takedown request timed out",
    });

    const queue = {
      getJob: vi.fn().mockResolvedValue(mockJob),
    } as unknown as Queue<TakedownJobPayload>;
    const service = createJobQueryService(queue);

    const result = await service.getById("job-1");

    expect(result?.status).toBe("failed");
    expect(result?.attempts).toBe(3);
    expect(result?.error).toBe("External takedown request timed out");
    expect(result?.result).toBeNull();
  });
});
