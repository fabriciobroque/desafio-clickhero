import type { ZodError } from "zod";
import type { ValidationFieldError } from "../utils/zod-errors.js";
import { toValidationFieldErrors } from "../utils/zod-errors.js";

export type AppErrorCode =
  | "VALIDATION_ERROR"
  | "BAD_REQUEST"
  | "NOT_FOUND"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

type AppErrorOptions = {
  httpStatus: number;
  code: AppErrorCode;
  details?: ValidationFieldError[];
  cause?: unknown;
};

/**
 * Erro de domínio da API. Usa `httpStatus` (não `statusCode`) para não ser
 * interceptado pelo serializador HTTP padrão do Fastify antes do handler global.
 */
export class AppError extends Error {
  readonly httpStatus: number;
  readonly code: AppErrorCode;
  readonly details?: ValidationFieldError[];

  constructor(message: string, options: AppErrorOptions) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.httpStatus = options.httpStatus;
    this.code = options.code;
    if (options.details !== undefined) {
      this.details = options.details;
    }
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function createValidationError(
  message: string,
  details: ValidationFieldError[],
): AppError {
  return new AppError(message, {
    httpStatus: 400,
    code: "VALIDATION_ERROR",
    details,
  });
}

export function createValidationErrorFromZod(
  zodError: ZodError,
  message: string,
): AppError {
  return createValidationError(message, toValidationFieldErrors(zodError));
}

export function createBadRequestError(message: string): AppError {
  return new AppError(message, {
    httpStatus: 400,
    code: "BAD_REQUEST",
  });
}

export function createNotFoundError(message: string): AppError {
  return new AppError(message, {
    httpStatus: 404,
    code: "NOT_FOUND",
  });
}

export function createServiceUnavailableError(
  message: string,
  cause?: unknown,
): AppError {
  return new AppError(message, {
    httpStatus: 503,
    code: "SERVICE_UNAVAILABLE",
    cause,
  });
}

export function createInternalError(cause?: unknown): AppError {
  return new AppError("An unexpected error occurred", {
    httpStatus: 500,
    code: "INTERNAL_ERROR",
    cause,
  });
}
