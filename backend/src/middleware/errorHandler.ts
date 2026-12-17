import { NextFunction, Request, Response } from 'express';
import { AppException } from '../exceptions';

/**
 * Centralized Express Error Handling Middleware.
 * Maps custom domain exceptions (ValidationException -> 400, UnauthorizedActionException -> 403,
 * ResourceNotFoundException -> 404, InvalidStateException / ResourceUnavailableException -> 409)
 * into a standardized JSON envelope.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppException) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        type: err.name,
        code: err.errorCode,
        statusCode: err.statusCode,
        message: err.message,
        details: err.details ?? null,
      },
    });
    return;
  }

  // Handle malformed JSON request bodies cleanly
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      error: {
        type: 'SyntaxError',
        code: 'INVALID_JSON',
        statusCode: 400,
        message: 'Malformed JSON request body.',
        details: null,
      },
    });
    return;
  }

  console.error('[DriveFlow Unhandled Error]', err);
  res.status(500).json({
    success: false,
    error: {
      type: 'InternalServerError',
      code: 'INTERNAL_SERVER_ERROR',
      statusCode: 500,
      message: err instanceof Error ? err.message : 'An unexpected error occurred.',
      details: null,
    },
  });
}
