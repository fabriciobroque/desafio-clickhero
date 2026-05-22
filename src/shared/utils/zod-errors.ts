import type { ZodError } from "zod";

export type ValidationFieldError = {
  path: string;
  message: string;
};

export function toValidationFieldErrors(error: ZodError): ValidationFieldError[] {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join(".") : "body",
    message: issue.message,
  }));
}
