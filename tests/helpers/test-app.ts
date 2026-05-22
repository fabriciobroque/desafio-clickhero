import type { FastifyInstance } from "fastify";
import { vi } from "vitest";
import { buildApp } from "../../src/api/app.js";
import type { AppDependencies } from "../../src/api/dependencies.js";
import { queuedEnqueueResult } from "./fixtures.js";

export function createMockDependencies(
  overrides: Partial<AppDependencies> = {},
): AppDependencies {
  return {
    takedownQueue: {
      enqueue: vi.fn().mockResolvedValue(queuedEnqueueResult),
    },
    jobQuery: {
      getById: vi.fn().mockResolvedValue(null),
    },
    ...overrides,
  };
}

export async function createTestApp(
  overrides: Partial<AppDependencies> = {},
): Promise<FastifyInstance> {
  const app = await buildApp({
    dependencies: createMockDependencies(overrides),
  });
  await app.ready();
  return app;
}
