import type { FastifyReply, FastifyRequest } from "fastify";
import { createServiceUnavailableError } from "../../shared/errors/app-error.js";
import { violationWebhookSchema } from "../../shared/schemas/violation.schema.js";
import type { TakedownQueueService } from "../../shared/services/takedown-queue.service.js";
import type { WebhookViolationAcceptedResponse } from "../../shared/types/api-responses.js";
import { parseOrThrow } from "../../shared/utils/zod-parse.js";

export function createWebhookViolationHandler(takedownQueue: TakedownQueueService) {
  return async function handleWebhookViolation(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const payload = parseOrThrow(
      violationWebhookSchema,
      request.body,
      "Invalid request body",
    );

    try {
      const result = await takedownQueue.enqueue(payload);
      const body: WebhookViolationAcceptedResponse = {
        jobId: result.jobId,
        status: result.status,
        deduplicated: result.deduplicated,
      };
      void reply.status(202).send(body);
    } catch (error) {
      throw createServiceUnavailableError("Queue is unavailable", error);
    }
  };
}
