import type { ErrorRequestHandler } from 'express'
import { AppError, PayloadTooLargeError, ValidationError } from '../errors/app-error.js'
import { mapPrismaError } from '../errors/prisma-errors.js'
import { NO_STORE } from '../http/cache.js'

interface BodyParserError {
  type: string
  status: number
}

function isBodyParserError(error: unknown): error is BodyParserError {
  return (
    error instanceof Error &&
    typeof (error as Partial<BodyParserError>).type === 'string' &&
    typeof (error as Partial<BodyParserError>).status === 'number'
  )
}

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error
  const prismaError = mapPrismaError(error)
  if (prismaError !== undefined) return prismaError
  if (isBodyParserError(error) && error.status < 500) {
    return error.type === 'entity.too.large'
      ? new PayloadTooLargeError()
      : new ValidationError(undefined, 'Malformed request body')
  }
  return new AppError('INTERNAL_ERROR', 'Internal server error', undefined, { cause: error })
}

/** Single error middleware, registered last. Never exposes stacks or internal messages. */
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }

  const appError = toAppError(error)
  if (appError.status >= 500) {
    req.log.error({ err: error }, 'Request failed')
  }

  res
    .status(appError.status)
    .setHeader('Cache-Control', NO_STORE)
    .json({
      error: {
        code: appError.code,
        message: appError.message,
        ...(appError.details !== undefined && { details: appError.details }),
        requestId: res.locals.requestId,
      },
    })
}
