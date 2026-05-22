export type TakedownExternalFailureReason =
  | "http_error"
  | "timeout"
  | "network";

export class TakedownExternalError extends Error {
  readonly reason: TakedownExternalFailureReason;
  readonly httpStatus?: number;

  constructor(
    message: string,
    options: {
      reason: TakedownExternalFailureReason;
      httpStatus?: number;
    },
  ) {
    super(message);
    this.name = "TakedownExternalError";
    this.reason = options.reason;
    if (options.httpStatus !== undefined) {
      this.httpStatus = options.httpStatus;
    }
  }
}
