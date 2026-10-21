import { ConflictError, NotFoundError, type AppError } from './app-error.js'

interface PrismaKnownError {
  name: string
  code: string
}

function isPrismaKnownError(error: unknown): error is PrismaKnownError {
  return (
    error instanceof Error &&
    error.name === 'PrismaClientKnownRequestError' &&
    typeof (error as Partial<PrismaKnownError>).code === 'string'
  )
}

/**
 * Maps Prisma request errors to API errors (spec §5): P2002 and P2003 -> CONFLICT, P2025 ->
 * NOT_FOUND. Detected by shape, so core does not import the generated client.
 */
export function mapPrismaError(error: unknown): AppError | undefined {
  if (!isPrismaKnownError(error)) return undefined
  switch (error.code) {
    case 'P2002':
      return new ConflictError('A record with the same unique value already exists', undefined, {
        cause: error,
      })
    case 'P2003':
      return new ConflictError(
        'The record is referenced by, or references, other records',
        undefined,
        {
          cause: error,
        },
      )
    case 'P2025':
      return new NotFoundError('Resource not found', { cause: error })
    default:
      return undefined
  }
}
