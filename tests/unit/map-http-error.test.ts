import type { FastifyRequest } from "fastify";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { mapHttpError } from "../../src/api/errors/map-http-error.js";
import {
  createNotFoundError,
  createValidationError,
} from "../../src/shared/errors/app-error.js";

function createMockRequest(): FastifyRequest {
  return {
    method: "POST",
    url: "/webhook/violation",
    log: {
      warn: () => undefined,
      error: () => undefined,
    },
  } as unknown as FastifyRequest;
}

describe("mapHttpError", () => {
  const request = createMockRequest();

  it("maps AppError to consistent JSON", () => {
    const error = createValidationError("Invalid request body", [
      { path: "adId", message: "Required" },
    ]);

    const mapped = mapHttpError(error, request);

    expect(mapped.statusCode).toBe(400);
    expect(mapped.body).toEqual({
      error: "VALIDATION_ERROR",
      message: "Invalid request body",
      details: [{ path: "adId", message: "Required" }],
    });
    expect(mapped.logLevel).toBe("warn");
  });

  it("maps ZodError to 400 with field details", () => {
    const schema = z.object({ adId: z.string().min(1) });
    const parsed = schema.safeParse({});
    if (parsed.success) {
      throw new Error("expected validation failure");
    }

    const mapped = mapHttpError(parsed.error, request);

    expect(mapped.statusCode).toBe(400);
    expect(mapped.body.error).toBe("VALIDATION_ERROR");
    expect(mapped.body.details?.some((d) => d.path === "adId")).toBe(true);
  });

  it("maps unexpected errors to 500 without leaking internals", () => {
    const mapped = mapHttpError(new Error("database exploded"), request);

    expect(mapped.statusCode).toBe(500);
    expect(mapped.body).toEqual({
      error: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    });
    expect("details" in mapped.body).toBe(false);
    expect(mapped.logLevel).toBe("error");
  });

  it("maps Fastify JSON parse errors to 400 BAD_REQUEST", () => {
    const mapped = mapHttpError(
      {
        code: "FST_ERR_CTP_INVALID_JSON_BODY",
        message: "Invalid JSON",
        name: "FastifyError",
      },
      request,
    );

    expect(mapped.statusCode).toBe(400);
    expect(mapped.body.error).toBe("BAD_REQUEST");
    expect(mapped.body.message).toBe("Request body must be valid JSON");
  });

  it("maps NOT_FOUND AppError", () => {
    const mapped = mapHttpError(createNotFoundError("Job not found"), request);

    expect(mapped.statusCode).toBe(404);
    expect(mapped.body.error).toBe("NOT_FOUND");
  });
});
