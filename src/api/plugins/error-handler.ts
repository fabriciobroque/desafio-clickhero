import type { FastifyError, FastifyInstance, FastifyRequest } from "fastify";
import { createNotFoundError } from "../../shared/errors/app-error.js";
import { mapHttpError, type MappedHttpError } from "../errors/map-http-error.js";

function logMappedError(
  request: FastifyRequest,
  mapped: MappedHttpError,
): void {
  const logPayload = {
    err: mapped.cause,
    statusCode: mapped.statusCode,
    errorCode: mapped.body.error,
    method: request.method,
    url: request.url,
  };

  if (mapped.logLevel === "error") {
    request.log.error(logPayload, mapped.logMessage);
    return;
  }

  request.log.warn(logPayload, mapped.logMessage);
}

/**
 * Registra handlers globais no app raiz (não encapsulado em plugin).
 * Garante JSON consistente para erros esperados e inesperados.
 */
export function setupErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (reply.sent) {
      return;
    }

    const mapped = mapHttpError(error, request);
    logMappedError(request, mapped);
    void reply.status(mapped.statusCode).send(mapped.body);
  });

  app.setNotFoundHandler((request, reply) => {
    const mapped = mapHttpError(createNotFoundError("Route not found"), request);
    logMappedError(request, mapped);
    void reply.status(mapped.statusCode).send(mapped.body);
  });
}
