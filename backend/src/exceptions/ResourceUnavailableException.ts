import { AppException } from './AppException';

/**
 * Thrown when a resource exists but cannot be allocated (e.g. renting a vehicle
 * that is already Rented or UnderMaintenance).
 * Maps to HTTP 409 Conflict (or 404 if explicitly constructed for missing resource).
 */
export class ResourceUnavailableException extends AppException {
  constructor(
    message: string,
    details?: Record<string, unknown>,
    statusCode: number = 409
  ) {
    super(message, statusCode, 'RESOURCE_UNAVAILABLE', details);
  }
}
