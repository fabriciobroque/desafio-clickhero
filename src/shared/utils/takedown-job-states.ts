/** Estados em que o job ainda ocupa a fila (não terminal). */
export const IN_FLIGHT_JOB_STATES = [
  "waiting",
  "active",
  "delayed",
  "paused",
  "prioritized",
  "waiting-children",
] as const;

export function isInFlightJobState(state: string): boolean {
  return (IN_FLIGHT_JOB_STATES as readonly string[]).includes(state);
}
