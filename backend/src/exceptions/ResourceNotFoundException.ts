import { AppException } from './AppException';

/**
 * Thrown when a requested entity ID does not exist in the repository.
 * Maps to HTTP 404 Not Found.
 */
export class ResourceNotFoundException extends AppException {
  constructor(resource: string, id: string) {
    super(`${resource} with ID '${id}' was not found.`, 404, 'RESOURCE_NOT_FOUND', {
      resource,
      id,
    });
  }
}
