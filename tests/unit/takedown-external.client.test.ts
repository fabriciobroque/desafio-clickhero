import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TakedownExternalError } from "../../src/shared/errors/takedown-external.error.js";
import {
  executeExternalTakedown,
  TAKEDOWN_EXTERNAL_POST_URL,
} from "../../src/shared/services/takedown-external.client.js";

describe("executeExternalTakedown", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns result on HTTP 2xx", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ id: 1 }), { status: 200 }),
    );

    const result = await executeExternalTakedown(5000);

    expect(result.externalStatus).toBe(200);
    expect(result.processedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/,
    );
    expect(fetch).toHaveBeenCalledWith(TAKEDOWN_EXTERNAL_POST_URL, {
      method: "GET",
      signal: expect.any(AbortSignal) as AbortSignal,
    });
  });

  it("throws on HTTP 4xx", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 404 }));

    await expect(executeExternalTakedown(5000)).rejects.toMatchObject({
      reason: "http_error",
      httpStatus: 404,
    } satisfies Partial<TakedownExternalError>);
  });

  it("throws on HTTP 5xx", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 503 }));

    await expect(executeExternalTakedown(5000)).rejects.toMatchObject({
      reason: "http_error",
      httpStatus: 503,
    } satisfies Partial<TakedownExternalError>);
  });

  it("throws on timeout", async () => {
    vi.mocked(fetch).mockRejectedValue(
      new DOMException("The operation timed out.", "TimeoutError"),
    );

    await expect(executeExternalTakedown(100)).rejects.toMatchObject({
      reason: "timeout",
    } satisfies Partial<TakedownExternalError>);
  });

  it("throws on network error", async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError("fetch failed"));

    await expect(executeExternalTakedown(5000)).rejects.toMatchObject({
      reason: "network",
    } satisfies Partial<TakedownExternalError>);
  });
});
