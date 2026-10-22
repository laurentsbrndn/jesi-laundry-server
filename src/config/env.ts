import { z } from 'zod'

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const

const origin = z.url({ protocol: /^https?$/ }).refine((value) => new URL(value).origin === value, {
  error: 'Must be an origin (scheme://host[:port]) without path or trailing slash',
})

/** Hosts that only exist on the machine of whoever is browsing, never a real frontend. */
function isLocalHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname === '[::1]' ||
    hostname === '0.0.0.0' ||
    /^127\./.test(hostname)
  )
}

/**
 * Where the visitor's IP is read from (docs/PLAN.md section 4). "auto" tries x-real-ip, then
 * x-forwarded-for, then the socket, and is for development and tests only. The others read exactly that
 * header and ignore the rest: x-vercel-forwarded-for is the one Vercel keeps when a proxy sits on top.
 */
export const CLIENT_IP_HEADERS = [
  'auto',
  'x-real-ip',
  'x-forwarded-for',
  'x-vercel-forwarded-for',
  'socket',
] as const

const databaseUrl = z.url({ protocol: /^postgres(ql)?$/ })

/** Treats `KEY=` (empty) like an unset key, so optional values can stay blank in .env. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional())

const mailFrom = z
  .string()
  .max(254)
  .regex(
    /^(?:[^<>@\r\n]+<[^<>@\s]+@[^<>@\s]+>|[^<>@\s]+@[^<>@\s]+)$/,
    'Must be "Name <email@domain>" or an email address',
  )

/** "a@x.id, b@y.id" -> ["a@x.id", "b@y.id"], 1 to 5 valid emails. */
/** Treats `KEY=` (empty) like an unset key so a default applies. */
const withDefault = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema)

const emailList = z
  .string()
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.length > 0),
  )
  .pipe(z.array(z.email()).min(1).max(5))

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
    CORS_ORIGINS: z
      .string()
      .transform((value) =>
        value
          .split(',')
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      )
      .pipe(z.array(origin).min(1)),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: databaseUrl,
    TEST_DATABASE_URL: optional(databaseUrl),
    SEED_ADMIN_EMAIL: optional(z.email().transform((value) => value.toLowerCase())),
    SEED_ADMIN_PASSWORD: optional(z.string().min(12, 'Must be at least 12 characters')),
    IP_HASH_SALT: z.string().min(32, 'Must be at least 32 characters'),
    SITE_URL: optional(origin),
    UPSTASH_REDIS_REST_URL: optional(z.url({ protocol: /^https?$/ })),
    UPSTASH_REDIS_REST_TOKEN: optional(z.string().min(1)),
    TURNSTILE_ENABLED: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.stringbool().default(true),
    ),
    TURNSTILE_SECRET_KEY: optional(z.string().min(1)),
    RESEND_API_KEY: optional(z.string().min(1)),
    MAIL_FROM: optional(mailFrom),
    INQUIRY_NOTIFY_TO: optional(emailList),
    CLOUDINARY_CLOUD_NAME: optional(
      z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, 'Letters, digits, "_" and "-" only'),
    ),
    CLOUDINARY_API_KEY: optional(z.string().min(1).max(100)),
    CLOUDINARY_API_SECRET: optional(z.string().min(1).max(200)),
    CLOUDINARY_FOLDER: withDefault(
      z
        .string()
        .max(100)
        .regex(
          /^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*$/,
          'Folder path without leading or trailing slash',
        )
        .default('jesi-laundry'),
    ),
    SESSION_COOKIE_NAME: withDefault(
      z
        .string()
        .regex(/^[A-Za-z0-9_-]{1,64}$/, 'Letters, digits, "_" and "-" only')
        .default('jl_session'),
    ),
    SESSION_TTL_DAYS: withDefault(z.coerce.number().int().min(1).max(30).default(7)),
    COOKIE_SAMESITE: withDefault(z.enum(['lax', 'none']).default('lax')),
    CLIENT_IP_HEADER: optional(z.enum(CLIENT_IP_HEADERS)),
    CRON_SECRET: optional(z.string().min(32, 'Must be at least 32 characters')),
    INQUIRY_RETENTION_SPAM_DAYS: withDefault(z.coerce.number().int().min(1).max(3650).default(30)),
    INQUIRY_RETENTION_CLOSED_DAYS: withDefault(
      z.coerce.number().int().min(1).max(3650).default(365),
    ),
    COOKIE_DOMAIN: optional(
      z
        .string()
        .regex(/^\.?[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/, 'Must be a domain such as .example.id'),
    ),
  })
  .superRefine((value, ctx) => {
    const require = (key: string, message: string) => {
      ctx.addIssue({ code: 'custom', path: [key], message })
    }
    const production = value.NODE_ENV === 'production'

    // CORS: a production allowlist holds the real frontend over https. A leftover
    // http://localhost:5173 would let any local app on a visitor's machine pass CORS and the Origin check.
    if (production) {
      for (const allowed of value.CORS_ORIGINS) {
        const url = new URL(allowed)
        if (url.protocol !== 'https:') {
          require('CORS_ORIGINS', `${allowed} must use https in production`)
        } else if (isLocalHost(url.hostname)) {
          require('CORS_ORIGINS', `${allowed} is a local address and cannot be allowed in production`)
        }
      }
    }

    // The rate limiters key on the visitor's IP. Which header carries it behind the frontend's rewrite
    // has to be measured on a Preview deployment, so production must name it instead of guessing.
    if (production) {
      if (value.CLIENT_IP_HEADER === undefined) {
        require('CLIENT_IP_HEADER', 'Required in production: name the header that carries the visitor IP (measure it on a Preview deployment, see README)')
      } else if (value.CLIENT_IP_HEADER === 'auto') {
        require('CLIENT_IP_HEADER', '"auto" is for development only: name one header in production')
      }
    }

    // Turnstile: the secret is needed while enabled; it can never be off in production (spec §7).
    if (value.TURNSTILE_ENABLED && value.TURNSTILE_SECRET_KEY === undefined) {
      require('TURNSTILE_SECRET_KEY', 'Required while TURNSTILE_ENABLED is true')
    }
    if (production && !value.TURNSTILE_ENABLED) {
      require('TURNSTILE_ENABLED', 'Must be true in production')
    }

    // Mail: a Resend key needs a sender and a recipient; production always needs all three.
    const mailConfigured = value.RESEND_API_KEY !== undefined
    if ((mailConfigured || production) && value.MAIL_FROM === undefined) {
      require('MAIL_FROM', 'Required when RESEND_API_KEY is set and in production')
    }
    if ((mailConfigured || production) && value.INQUIRY_NOTIFY_TO === undefined) {
      require('INQUIRY_NOTIFY_TO', 'Required when RESEND_API_KEY is set and in production')
    }
    if (production && !mailConfigured) {
      require('RESEND_API_KEY', 'Required in production')
    }

    // Cloudinary: all three credentials or none; media uploads cannot work without them in production.
    const cloudinary = [
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
    ] as const
    const cloudinarySet = cloudinary.filter((key) => value[key] !== undefined)
    if (cloudinarySet.length > 0 && cloudinarySet.length < cloudinary.length) {
      for (const key of cloudinary.filter((name) => value[name] === undefined)) {
        require(key, 'Required when another CLOUDINARY_* credential is set')
      }
    }
    if (production && cloudinarySet.length === 0) {
      require('CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required in production')
    }

    // The Upstash pair is all-or-nothing, and mandatory in production (spec §8).
    const hasUrl = value.UPSTASH_REDIS_REST_URL !== undefined
    const hasToken = value.UPSTASH_REDIS_REST_TOKEN !== undefined
    if (hasUrl !== hasToken) {
      ctx.addIssue({
        code: 'custom',
        path: [hasUrl ? 'UPSTASH_REDIS_REST_TOKEN' : 'UPSTASH_REDIS_REST_URL'],
        message: 'Required when the other Upstash key is set',
      })
    }
    if (value.NODE_ENV === 'production' && !(hasUrl && hasToken)) {
      ctx.addIssue({
        code: 'custom',
        path: ['UPSTASH_REDIS_REST_URL'],
        message: 'UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required in production',
      })
    }

    // The cleanup cron is authenticated by this secret; without it the route can never be called.
    if (production && value.CRON_SECRET === undefined) {
      require('CRON_SECRET', 'Required in production (Vercel sends it to the cron route)')
    }

    // Either both seed credentials are given or neither (spec §9.6).
    if ((value.SEED_ADMIN_EMAIL === undefined) !== (value.SEED_ADMIN_PASSWORD === undefined)) {
      const missing =
        value.SEED_ADMIN_EMAIL === undefined ? 'SEED_ADMIN_EMAIL' : 'SEED_ADMIN_PASSWORD'
      ctx.addIssue({
        code: 'custom',
        path: [missing],
        message: 'Required when the other seed admin key is set',
      })
    }
  })

/** Parses raw environment variables; the error lists every missing or invalid key at once. */
export function parseEnv(source: Record<string, string | undefined>): z.output<typeof envSchema> {
  const result = envSchema.safeParse(source)
  if (!result.success) {
    const lines = result.error.issues.map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
    throw new Error(`Invalid environment variables:\n${lines.join('\n')}`)
  }
  return result.data
}

export const env = parseEnv(process.env)
