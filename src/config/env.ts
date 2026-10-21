import { z } from 'zod'

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const

const origin = z.url({ protocol: /^https?$/ }).refine((value) => new URL(value).origin === value, {
  error: 'Must be an origin (scheme://host[:port]) without path or trailing slash',
})

const databaseUrl = z.url({ protocol: /^postgres(ql)?$/ })

/** Treats `KEY=` (empty) like an unset key, so optional values can stay blank in .env. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional())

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
  })
  .superRefine((value, ctx) => {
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
