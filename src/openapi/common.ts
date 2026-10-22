import { z } from 'zod'
import type { ZodOpenApiResponsesObject } from 'zod-openapi'
import { ERROR_STATUS, type ErrorCode } from '../core/errors/error-codes.js'
import type { MediaDto } from '../modules/media/index.js'

/**
 * Compile-time guard for response schemas: the schema's output must be assignable to the DTO the
 * mapper returns, so a missing or mistyped field fails `npm run typecheck`. Extra fields in the schema
 * are caught by the contract tests, which parse real responses with strict objects.
 */
export function describesDto<Dto>() {
  return <S extends z.ZodType>(schema: S, ..._check: z.output<S> extends Dto ? [] : [never]): S =>
    schema
}

/** `{ data }`, the success envelope of every endpoint that returns a body. */
export const dataOf = <S extends z.ZodType>(data: S) => z.strictObject({ data })

export const pageMeta = z
  .strictObject({
    page: z.int().min(1),
    pageSize: z.int().min(1),
    total: z.int().min(0),
    totalPages: z.int().min(0),
  })
  .meta({ id: 'PageMeta' })

/** `{ data: [...], meta }`, the envelope of paginated lists. */
export const pagedOf = <S extends z.ZodType>(item: S) =>
  z.strictObject({ data: z.array(item), meta: pageMeta })

/** Present in create and update responses when the request was accepted with a caution (admin API). */
export const warningsMeta = z
  .strictObject({
    warnings: z.array(z.strictObject({ field: z.string(), message: z.string() })),
  })
  .meta({ id: 'WarningsMeta' })

export const errorResponseBody = z
  .strictObject({
    error: z.strictObject({
      code: z.enum(Object.keys(ERROR_STATUS) as [ErrorCode, ...ErrorCode[]]),
      message: z.string(),
      details: z
        .unknown()
        .optional()
        .meta({ description: 'Field-level problems for VALIDATION_ERROR, or other context.' }),
      requestId: z.string().meta({ description: 'Also sent in the X-Request-Id header.' }),
    }),
  })
  .meta({ id: 'ErrorResponse' })

const ERROR_DESCRIPTIONS: Record<number, string> = {
  400: 'Invalid request (VALIDATION_ERROR or BOT_CHECK_FAILED)',
  401: 'Not signed in, or wrong credentials (UNAUTHENTICATED)',
  403: 'Signed in but not allowed, or the Origin header is missing or not allowed (FORBIDDEN)',
  404: 'Not found (NOT_FOUND)',
  409: 'Conflicts with the current state (CONFLICT)',
  413: 'Request body is larger than 100 kB (PAYLOAD_TOO_LARGE)',
  429: 'Too many requests (RATE_LIMITED); see the Retry-After header',
  500: 'Unexpected server error (INTERNAL_ERROR)',
}

type ErrorStatus = 400 | 401 | 403 | 404 | 409 | 413 | 429 | 500

/** The error envelope for each listed status, plus the 500 every endpoint can answer. */
export function errorResponses(...statuses: ErrorStatus[]): ZodOpenApiResponsesObject {
  const all = [...new Set<ErrorStatus>([...statuses, 500])].sort((a, b) => a - b)
  return Object.fromEntries(
    all.map((status) => [
      String(status),
      {
        description: ERROR_DESCRIPTIONS[status] ?? 'Error',
        content: { 'application/json': { schema: errorResponseBody } },
      },
    ]),
  )
}

export function jsonResponse(description: string, schema: z.ZodType) {
  return { description, content: { 'application/json': { schema } } }
}

export const CACHE_NOTE =
  'Public and CDN-cacheable for 60 seconds, so an admin edit can take up to a minute to appear.'

/** An image served by Cloudinary. `altText` is for accessibility and may be empty. */
export const mediaSchema = describesDto<MediaDto>()(
  z
    .strictObject({
      url: z.string().meta({ format: 'uri' }),
      width: z.int(),
      height: z.int(),
      altText: z.string().nullable(),
    })
    .meta({ id: 'Media' }),
)

export const nullableMedia = mediaSchema.nullable()
