import type { ZodSchema } from "zod";
import { createValidationErrorFromZod } from "../errors/app-error.js";

export function parseOrThrow<T>(
  schema: ZodSchema<T>,
  data: unknown,
  message: string,
): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw createValidationErrorFromZod(result.error, message);
  }

  return result.data;
}
