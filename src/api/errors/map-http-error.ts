import type { FastifyError, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import {
  AppError,
  createBadRequestError,
  createInternalError,
  createNotFoundError,
  createValidationErrorFromZod,
  isAppError,
} from "../../shared/errors/app-error.js";
import type { ErrorResponse } from "../../shared/types/api-responses.js";

const JSON_BODY_ERROR_CODES = new Set([
  "FST_ERR_CTP_INVALID_JSON_BODY",
  "FST_ERR_CTP_EMPTY_JSON_BODY",
  "FST_ERR_CTP_INVALID_JSON_CONTENT_TYPE",
]);

export type MappedHttpError = {
  statusCode: number;
  body: ErrorResponse;
  logLevel: "warn" | "error";
  logMessage: string;
  cause?: unknown;
};

function toErrorResponse(error: AppError): ErrorResponse {
  const body: ErrorResponse = {
    error: error.code,
    message: error.message,
  };
  if (error.details !== undefined) {
    body.details = error.details;
  }
  return body;
}

function mapFastifyClientError(error: FastifyError): AppError | null {
  if (JSON_BODY_ERROR_CODES.has(error.code)) {
    return createBadRequestError("Request body must be valid JSON");
  }

  if (error.statusCode === 404) {
    return createNotFoundError("Route not found");
  }

  if (error.statusCode === 400) {
    return createBadRequestError(error.message);
  }

  return null;
}

export function mapHttpError(
  error: unknown,
  request: FastifyRequest,
): MappedHttpError {
  if (error instanceof ZodError) {
    const appError = createValidationErrorFromZod(
      error,
      "Request validation failed",
    );
    return {
      statusCode: appError.httpStatus,
      body: toErrorResponse(appError),
      logLevel: "warn",
      logMessage: "Validation failed",
      cause: error,
    };
  }

  if (isAppError(error)) {
    return {
      statusCode: error.httpStatus,
      body: toErrorResponse(error),
      logLevel: error.httpStatus >= 500 ? "error" : "warn",
      logMessage: `Application error: ${error.code}`,
      cause: error.cause,
    };
  }

  const fastifyError = error as FastifyError;
  if (typeof fastifyError.code === "string") {
    const clientError = mapFastifyClientError(fastifyError);
    if (clientError) {
      return {
        statusCode: clientError.httpStatus,
        body: toErrorResponse(clientError),
        logLevel: "warn",
        logMessage: `Client error: ${fastifyError.code}`,
        cause: error,
      };
    }
  }

  const internal = createInternalError(error);

  return {
    statusCode: internal.httpStatus,
    body: toErrorResponse(internal),
    logLevel: "error",
    logMessage: `Unhandled error on ${request.method} ${request.url}`,
    cause: error,
  };
}
