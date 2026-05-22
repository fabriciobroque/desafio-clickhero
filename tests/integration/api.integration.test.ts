import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ErrorResponse,
  HealthResponse,
  JobDetailResponse,
  WebhookViolationAcceptedResponse,
} from "../../src/shared/types/api-responses.js";
import {
  completedJobDetail,
  deterministicJobId,
  existingEnqueueResult,
  queuedEnqueueResult,
  validViolationPayload,
} from "../helpers/fixtures.js";
import { createTestApp } from "../helpers/test-app.js";

describe("API integration", () => {
  let app: FastifyInstance;
  let enqueueMock: ReturnType<typeof vi.fn>;
  let getByIdMock: ReturnType<typeof vi.fn>;

  beforeAll(async () => {
    enqueueMock = vi.fn().mockResolvedValue(queuedEnqueueResult);
    getByIdMock = vi.fn().mockResolvedValue(null);

    app = await createTestApp({
      takedownQueue: { enqueue: enqueueMock },
      jobQuery: { getById: getByIdMock },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe("GET /health", () => {
    it("returns 200 with status ok and uptime", async () => {
      const response = await app.inject({ method: "GET", url: "/health" });

      expect(response.statusCode).toBe(200);

      const body = response.json<HealthResponse>();
      expect(body.status).toBe("ok");
      expect(body.uptime).toBeGreaterThanOrEqual(0);
      expect(body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  describe("POST /webhook/violation", () => {
    beforeEach(() => {
      enqueueMock.mockReset();
      enqueueMock.mockResolvedValue(queuedEnqueueResult);
    });

    it("returns 202 with jobId when payload is valid", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/webhook/violation",
        payload: validViolationPayload,
      });

      expect(response.statusCode).toBe(202);
      expect(response.json<WebhookViolationAcceptedResponse>()).toEqual(
        queuedEnqueueResult,
      );
      expect(enqueueMock).toHaveBeenCalledOnce();
      expect(enqueueMock).toHaveBeenCalledWith(validViolationPayload);
    });

    it("returns 400 when payload is invalid (missing required fields)", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/webhook/violation",
        payload: {
          tenantId: validViolationPayload.tenantId,
          violationType: validViolationPayload.violationType,
          severity: validViolationPayload.severity,
          detectedAt: validViolationPayload.detectedAt,
        },
      });

      expect(response.statusCode).toBe(400);

      const body = response.json<ErrorResponse>();
      expect(body.error).toBe("VALIDATION_ERROR");
      expect(body.details?.some((issue) => issue.path === "adId")).toBe(true);
      expect(enqueueMock).not.toHaveBeenCalled();
    });

    it("returns 400 when violationType enum is invalid", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/webhook/violation",
        payload: {
          ...validViolationPayload,
          violationType: "INVALID_TYPE",
        },
      });

      expect(response.statusCode).toBe(400);

      const body = response.json<ErrorResponse>();
      expect(body.error).toBe("VALIDATION_ERROR");
      expect(body.details?.some((issue) => issue.path === "violationType")).toBe(
        true,
      );
      expect(enqueueMock).not.toHaveBeenCalled();
    });

    it("returns 400 when detectedAt is invalid", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/webhook/violation",
        payload: {
          ...validViolationPayload,
          detectedAt: "not-a-datetime",
        },
      });

      expect(response.statusCode).toBe(400);

      const body = response.json<ErrorResponse>();
      expect(body.error).toBe("VALIDATION_ERROR");
      expect(body.details?.some((issue) => issue.path === "detectedAt")).toBe(
        true,
      );
      expect(enqueueMock).not.toHaveBeenCalled();
    });

    it("returns deduplicated job when same adId + tenantId is submitted again", async () => {
      enqueueMock
        .mockResolvedValueOnce(queuedEnqueueResult)
        .mockResolvedValueOnce(existingEnqueueResult);

      const first = await app.inject({
        method: "POST",
        url: "/webhook/violation",
        payload: validViolationPayload,
      });

      const second = await app.inject({
        method: "POST",
        url: "/webhook/violation",
        payload: validViolationPayload,
      });

      expect(first.statusCode).toBe(202);
      expect(second.statusCode).toBe(202);

      expect(first.json<WebhookViolationAcceptedResponse>()).toEqual(
        queuedEnqueueResult,
      );
      expect(second.json<WebhookViolationAcceptedResponse>()).toEqual(
        existingEnqueueResult,
      );

      expect(enqueueMock).toHaveBeenCalledTimes(2);
      expect(second.json<WebhookViolationAcceptedResponse>().jobId).toBe(
        deterministicJobId,
      );
      expect(second.json<WebhookViolationAcceptedResponse>().deduplicated).toBe(
        true,
      );
    });
  });

  describe("GET /jobs/:id", () => {
    beforeEach(() => {
      getByIdMock.mockReset();
    });

    it("returns 404 when job does not exist", async () => {
      getByIdMock.mockResolvedValue(null);

      const response = await app.inject({
        method: "GET",
        url: "/jobs/unknown-job-id",
      });

      expect(response.statusCode).toBe(404);

      const body = response.json<ErrorResponse>();
      expect(body.error).toBe("NOT_FOUND");
      expect(body.message).toBe("Job not found");
    });

    it("returns 200 with job details when job exists", async () => {
      getByIdMock.mockResolvedValue(completedJobDetail);

      const response = await app.inject({
        method: "GET",
        url: `/jobs/${deterministicJobId}`,
      });

      expect(response.statusCode).toBe(200);
      expect(response.json<JobDetailResponse>()).toEqual(completedJobDetail);
      expect(getByIdMock).toHaveBeenCalledWith(deterministicJobId);
    });
  });
});
