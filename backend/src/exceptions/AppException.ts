/**
 * Base domain exception for DriveFlow.
 * Carries an HTTP status code and machine-readable error code so the
 * Express error middleware can map domain errors cleanly without leaking internals.
 */
export abstract class AppException extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    statusCode: number,
    errorCode: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
