import { AppException } from './AppException';

/**
 * Thrown when a domain entity attempts a disallowed state transition
 * (e.g. Returned -> Rented, Available -> Returned, or UnderMaintenance -> Rented).
 * Maps to HTTP 409 Conflict.
 */
export class InvalidStateException extends AppException {
  constructor(
    entity: string,
    currentState: string,
    targetState: string,
    reason?: string
  ) {
    const message =
      reason ??
      `Invalid state transition for ${entity}: cannot transition from '${currentState}' to '${targetState}'.`;
    super(message, 409, 'INVALID_STATE_TRANSITION', {
      entity,
      currentState,
      targetState,
    });
  }
}
