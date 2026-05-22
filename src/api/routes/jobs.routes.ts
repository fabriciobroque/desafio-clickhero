import type { FastifyPluginCallback } from "fastify";
import type { AppDependencies } from "../dependencies.js";
import { createGetJobHandler } from "../handlers/get-job.handler.js";

export const jobsRoutes: FastifyPluginCallback<AppDependencies> = (
  app,
  opts,
  done,
) => {
  const handler = createGetJobHandler(opts.jobQuery);
  app.get("/jobs/:id", handler);
  done();
};
