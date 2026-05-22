import type { ViolationWebhookPayload } from "./violation.types.js";

/** Payload enfileirado no job de takedown (dados validados do webhook). */
export type TakedownJobPayload = ViolationWebhookPayload;

export type TakedownJobResult = {
  externalStatus: number;
  processedAt: string;
};

export type WebhookJobStatus = "queued" | "existing";

export type EnqueueTakedownResult = {
  jobId: string;
  status: WebhookJobStatus;
  deduplicated: boolean;
};
