import { AppException } from './AppException';

/**
 * Thrown when an actor lacks permission to perform a domain operation
 * (e.g. a Customer attempting a FleetManager-only maintenance or fleet deletion action).
 * Maps to HTTP 403 Forbidden.
 */
export class UnauthorizedActionException extends AppException {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 403, 'UNAUTHORIZED_ACTION', details);
  }
}
