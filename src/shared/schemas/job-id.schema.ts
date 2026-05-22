import { z } from "zod";

export const jobIdParamSchema = z
  .string()
  .trim()
  .min(1, "job id is required")
  .max(256, "job id is too long");
