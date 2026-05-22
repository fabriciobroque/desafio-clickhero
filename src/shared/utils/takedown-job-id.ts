/**
 * Idempotência via jobId determinístico no BullMQ (sem banco de dados).
 *
 * Formato: `takedown:{tenantId}:{adId}`
 *
 * O BullMQ garante unicidade do jobId na fila. Antes de enfileirar, consultamos
 * `queue.getJob(jobId)`; se o job estiver em estado "em voo" (waiting, active,
 * delayed, paused, prioritized, waiting-children), retornamos o job existente.
 * Se estiver completed/failed, removemos o registro antigo e permitimos novo
 * enqueue — assim só bloqueamos jobs simultâneos, não violações futuras.
 */
export function buildTakedownJobId(tenantId: string, adId: string): string {
  return `takedown:${tenantId}:${adId}`;
}
