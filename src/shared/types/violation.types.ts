import type { z } from "zod";
import type {
  severitySchema,
  violationTypeSchema,
  violationWebhookSchema,
} from "../schemas/violation.schema.js";

export type ViolationType = z.infer<typeof violationTypeSchema>;
export type Severity = z.infer<typeof severitySchema>;
export type ViolationWebhookPayload = z.infer<typeof violationWebhookSchema>;
