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

/** A `translations` map in an admin response: language code to that language's texts. */
export const translationsOf = <S extends z.ZodType>(text: S) =>
  z.record(z.string(), text).meta({
    description:
      'Every language that has a translation, keyed by language code (see GET /locales). ' +
      'The default language is always present.',
  })

export const TRANSLATIONS_NOTE =
  "`translations` maps a language code to that language's texts. On create the default language is " +
  'required. On update only the languages you send are written (each one is created or updated; an ' +
  'omitted optional text keeps its value, `null` clears it); other languages stay as they are. ' +
  'Everything, including the audit row, is one transaction.'

export const DELETE_TRANSLATION_NOTE =
  'Deletes one language. The default language cannot be deleted (400). 404 if that language has no translation.'

/** `meta` of every language-dependent public response. */
export const localeMeta = z
  .strictObject({
    locale: z.string().meta({ description: 'The language of the texts in `data`.' }),
    fallback: z.boolean().meta({
      description:
        'True when at least one item shows the default language because the requested one is not translated yet.',
    }),
  })
  .meta({ id: 'LocaleMeta' })

/** `{ data, meta: { locale, fallback } }` for a public endpoint whose texts depend on `?lang=`. */
export const localizedDataOf = <S extends z.ZodType>(data: S) =>
  z.strictObject({ data, meta: localeMeta })

const localizedPageMeta = pageMeta.extend(localeMeta.shape).meta({ id: 'LocalizedPageMeta' })

/** The paginated variant: page numbers plus the language meta. */
export const localizedPagedOf = <S extends z.ZodType>(item: S) =>
  z.strictObject({ data: z.array(item), meta: localizedPageMeta })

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

/** Success envelope of an admin create or update that can carry `meta.warnings`. */
export const dataWithWarnings = <S extends z.ZodType>(data: S) =>
  z.strictObject({ data, meta: warningsMeta.optional() })

export type AdminRole = 'OWNER' | 'EDITOR'

/** Every admin operation needs the session cookie. */
export const SESSION_SECURITY = [{ sessionCookie: [] }]

const ADMIN_ORIGIN_NOTE =
  'A state-changing request must carry an `Origin` header listed in `CORS_ORIGINS`; otherwise it is refused with 403.'

/**
 * The description every admin operation starts with: who may call it and, for writes, the Origin
 * rule. `extra` is the operation's own explanation.
 */
export function adminDescription(
  roles: readonly AdminRole[],
  options: { write: boolean; extra?: string },
): string {
  const who = roles.length === 2 ? 'Roles: OWNER and EDITOR.' : `Role: ${roles.join(', ')} only.`
  const parts = [who, options.write ? ADMIN_ORIGIN_NOTE : undefined, options.extra]
  return parts.filter((part): part is string => part !== undefined).join(' ')
}

/**
 * Errors of an admin operation: 401 (no session) and 403 (wrong role or Origin) always, plus the
 * given statuses, plus 413/500 where they can happen. Reads pass no body, so 413 is never listed there.
 */
export function adminErrors(...statuses: ErrorStatus[]): ZodOpenApiResponsesObject {
  return errorResponses(401, 403, ...statuses)
}

/** The empty success answer of deletes, reorders, and password changes. */
export const NO_CONTENT = { description: 'Done; there is no body' }
