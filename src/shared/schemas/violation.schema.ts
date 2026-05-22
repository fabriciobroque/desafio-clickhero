import { z } from "zod";

export const violationTypeSchema = z.enum([
  "PROHIBITED_TERM",
  "BRAND_VIOLATION",
  "COMPLIANCE_FAIL",
]);

export const severitySchema = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

export const violationWebhookSchema = z.object({
  adId: z.string().trim().min(1, "adId is required"),
  tenantId: z.string().trim().min(1, "tenantId is required"),
  violationType: violationTypeSchema,
  severity: severitySchema,
  detectedAt: z
    .string()
    .datetime({ message: "detectedAt must be a valid ISO 8601 datetime" }),
});
