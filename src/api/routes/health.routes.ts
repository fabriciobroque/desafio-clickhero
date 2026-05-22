import type { FastifyPluginCallback } from "fastify";
import type { HealthResponse } from "../../shared/types/api-responses.js";

const startedAt = Date.now();

export const healthRoutes: FastifyPluginCallback = (app, _opts, done) => {
  app.get("/health", (): HealthResponse => {
    return {
      status: "ok",
      uptime: Math.floor((Date.now() - startedAt) / 1000),
      timestamp: new Date().toISOString(),
    };
  });

  done();
};
