import { ERROR_STATUS, type ErrorCode } from './error-codes.js'

export class AppError extends Error {
  readonly code: ErrorCode
  readonly status: number
  readonly details: unknown

  constructor(code: ErrorCode, message: string, details?: unknown, options?: ErrorOptions) {
    super(message, options)
    this.name = new.target.name
    this.code = code
    this.status = ERROR_STATUS[code]
    this.details = details
  }
}

export class ValidationError extends AppError {
  constructor(details?: unknown, message = 'Invalid request') {
    super('VALIDATION_ERROR', message, details)
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found', options?: ErrorOptions) {
    super('NOT_FOUND', message, undefined, options)
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict', details?: unknown, options?: ErrorOptions) {
    super('CONFLICT', message, details, options)
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = 'Request body is too large') {
    super('PAYLOAD_TOO_LARGE', message)
  }
}

export class RateLimitedError extends AppError {
  constructor(message = 'Too many requests, please try again later') {
    super('RATE_LIMITED', message)
  }
}

export class BotCheckFailedError extends AppError {
  constructor(message = 'Bot check failed, please try again') {
    super('BOT_CHECK_FAILED', message)
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = 'Authentication required') {
    super('UNAUTHENTICATED', message)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You are not allowed to do this') {
    super('FORBIDDEN', message)
  }
}
