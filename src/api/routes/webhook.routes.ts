import type { FastifyPluginCallback } from "fastify";
import type { AppDependencies } from "../dependencies.js";
import { createWebhookViolationHandler } from "../handlers/webhook-violation.handler.js";

export const webhookRoutes: FastifyPluginCallback<
  Pick<AppDependencies, "takedownQueue">
> = (app, opts, done) => {
  const handler = createWebhookViolationHandler(opts.takedownQueue);
  app.post("/webhook/violation", handler);
  done();
};
