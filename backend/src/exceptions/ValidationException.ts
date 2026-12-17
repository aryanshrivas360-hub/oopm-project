import { AppException } from './AppException';

/**
 * Thrown when input fields fail domain validation (e.g. negative rate, invalid days, empty plate).
 * Maps to HTTP 400 Bad Request.
 */
export class ValidationException extends AppException {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}
