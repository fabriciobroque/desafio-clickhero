import type { FastifyReply, FastifyRequest } from "fastify";
import { createNotFoundError } from "../../shared/errors/app-error.js";
import { jobIdParamSchema } from "../../shared/schemas/job-id.schema.js";
import type { JobQueryService } from "../../shared/services/job-query.service.js";
import { parseOrThrow } from "../../shared/utils/zod-parse.js";

type GetJobParams = {
  id: string;
};

export function createGetJobHandler(jobQuery: JobQueryService) {
  return async function handleGetJob(
    request: FastifyRequest<{ Params: GetJobParams }>,
    reply: FastifyReply,
  ): Promise<void> {
    const jobId = parseOrThrow(
      jobIdParamSchema,
      request.params.id,
      "Invalid job id",
    );

    const job = await jobQuery.getById(jobId);

    if (!job) {
      throw createNotFoundError("Job not found");
    }

    void reply.status(200).send(job);
  };
}
