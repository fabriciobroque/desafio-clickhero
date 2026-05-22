import Fastify from "fastify";
import { closeRedisConnection } from "../shared/infra/redis.js";
import { closeTakedownQueue } from "../shared/infra/queue.js";
import { createJobQueryService } from "../shared/services/job-query.service.js";
import { createTakedownQueueService } from "../shared/services/takedown-queue.service.js";
import type { AppDependencies } from "./dependencies.js";
import { setupErrorHandling } from "./plugins/error-handler.js";
import { healthRoutes } from "./routes/health.routes.js";
import { jobsRoutes } from "./routes/jobs.routes.js";
import { webhookRoutes } from "./routes/webhook.routes.js";

export type BuildAppOptions = {
  dependencies?: Partial<AppDependencies>;
};

export async function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: true,
  });

  const takedownQueue =
    options.dependencies?.takedownQueue ?? createTakedownQueueService();
  const jobQuery =
    options.dependencies?.jobQuery ?? createJobQueryService();

  const usesDefaultQueue =
    options.dependencies?.takedownQueue === undefined &&
    options.dependencies?.jobQuery === undefined;

  if (usesDefaultQueue) {
    app.addHook("onClose", async () => {
      await closeTakedownQueue();
      await closeRedisConnection();
    });
  }

  setupErrorHandling(app);
  await app.register(healthRoutes);
  const deps: AppDependencies = { takedownQueue, jobQuery };

  await app.register(webhookRoutes, deps);
  await app.register(jobsRoutes, deps);

  return app;
}
