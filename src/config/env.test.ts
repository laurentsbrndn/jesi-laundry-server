import { describe, expect, it } from 'vitest'
import { parseEnv } from './env.js'

const CRON = 'c'.repeat(32)

const BASE = {
  CORS_ORIGINS: 'http://localhost:5173',
  DATABASE_URL: 'postgresql://user:pass@ep-x-pooler.region.aws.neon.tech/neondb?sslmode=require',
  IP_HASH_SALT: 'a'.repeat(32),
  TURNSTILE_ENABLED: 'false',
}

describe('parseEnv', () => {
  it('applies defaults and splits and trims CORS_ORIGINS', () => {
    expect(
      parseEnv({ ...BASE, CORS_ORIGINS: ' http://localhost:5173 , https://fe.vercel.app ,' }),
    ).toEqual({
      NODE_ENV: 'development',
      LOG_LEVEL: 'info',
      CORS_ORIGINS: ['http://localhost:5173', 'https://fe.vercel.app'],
      PORT: 3000,
      DATABASE_URL: BASE.DATABASE_URL,
      IP_HASH_SALT: BASE.IP_HASH_SALT,
      TURNSTILE_ENABLED: false,
      SESSION_COOKIE_NAME: 'jl_session',
      SESSION_TTL_DAYS: 7,
      COOKIE_SAMESITE: 'lax',
      CLOUDINARY_FOLDER: 'jesi-laundry',
      INQUIRY_RETENTION_SPAM_DAYS: 30,
      INQUIRY_RETENTION_CLOSED_DAYS: 365,
    })
  })

  it('coerces PORT to a number', () => {
    expect(parseEnv({ ...BASE, PORT: '4000' }).PORT).toBe(4000)
  })

  it('lists every missing or invalid key in a single error', () => {
    expect(() => parseEnv({ NODE_ENV: 'staging', LOG_LEVEL: 'loud', PORT: 'abc' })).toThrowError(
      /NODE_ENV[\s\S]*LOG_LEVEL[\s\S]*CORS_ORIGINS[\s\S]*PORT[\s\S]*DATABASE_URL[\s\S]*IP_HASH_SALT/,
    )
  })

  it.each([
    ['trailing slash', 'https://fe.vercel.app/'],
    ['path', 'https://fe.vercel.app/admin'],
    ['non-http scheme', 'ftp://fe.vercel.app'],
    ['not a URL', 'localhost:5173'],
    ['empty list', ' , '],
  ])('rejects CORS_ORIGINS with %s', (_case, value) => {
    expect(() => parseEnv({ ...BASE, CORS_ORIGINS: value })).toThrowError(/CORS_ORIGINS/)
  })

  describe('database URLs', () => {
    it.each([
      ['missing', undefined],
      ['not a URL', 'neondb'],
      ['wrong scheme', 'mysql://user:pass@host/db'],
    ])('rejects a DATABASE_URL that is %s', (_case, value) => {
      expect(() => parseEnv({ ...BASE, DATABASE_URL: value })).toThrowError(/DATABASE_URL/)
    })

    it('accepts postgres:// and treats an empty TEST_DATABASE_URL as unset', () => {
      const parsed = parseEnv({
        ...BASE,
        DATABASE_URL: 'postgres://user:pass@host/db',
        TEST_DATABASE_URL: '',
      })

      expect(parsed.TEST_DATABASE_URL).toBeUndefined()
    })

    it('validates TEST_DATABASE_URL when set', () => {
      expect(() => parseEnv({ ...BASE, TEST_DATABASE_URL: 'nope' })).toThrowError(
        /TEST_DATABASE_URL/,
      )
    })
  })

  describe('seed admin credentials', () => {
    const PASSWORD = 'correct horse battery'

    it('allows both to be absent or empty', () => {
      const parsed = parseEnv({ ...BASE, SEED_ADMIN_EMAIL: '', SEED_ADMIN_PASSWORD: '' })

      expect(parsed.SEED_ADMIN_EMAIL).toBeUndefined()
      expect(parsed.SEED_ADMIN_PASSWORD).toBeUndefined()
    })

    it('lowercases the email when both are set', () => {
      const parsed = parseEnv({
        ...BASE,
        SEED_ADMIN_EMAIL: 'Owner@Example.ID',
        SEED_ADMIN_PASSWORD: PASSWORD,
      })

      expect(parsed.SEED_ADMIN_EMAIL).toBe('owner@example.id')
      expect(parsed.SEED_ADMIN_PASSWORD).toBe(PASSWORD)
    })

    it('requires the password when only the email is set', () => {
      expect(() => parseEnv({ ...BASE, SEED_ADMIN_EMAIL: 'owner@example.id' })).toThrowError(
        /SEED_ADMIN_PASSWORD/,
      )
    })

    it('requires the email when only the password is set', () => {
      expect(() => parseEnv({ ...BASE, SEED_ADMIN_PASSWORD: PASSWORD })).toThrowError(
        /SEED_ADMIN_EMAIL/,
      )
    })

    it('rejects passwords shorter than 12 characters and invalid emails', () => {
      expect(() =>
        parseEnv({ ...BASE, SEED_ADMIN_EMAIL: 'owner@example.id', SEED_ADMIN_PASSWORD: 'short' }),
      ).toThrowError(/SEED_ADMIN_PASSWORD: Must be at least 12 characters/)
      expect(() =>
        parseEnv({ ...BASE, SEED_ADMIN_EMAIL: 'not-an-email', SEED_ADMIN_PASSWORD: PASSWORD }),
      ).toThrowError(/SEED_ADMIN_EMAIL/)
    })
  })

  describe('IP_HASH_SALT, SITE_URL, and Upstash', () => {
    const UPSTASH = {
      UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'token',
    }

    it('requires a salt of at least 32 characters', () => {
      expect(() => parseEnv({ ...BASE, IP_HASH_SALT: undefined })).toThrowError(/IP_HASH_SALT/)
      expect(() => parseEnv({ ...BASE, IP_HASH_SALT: 'short' })).toThrowError(/IP_HASH_SALT/)
    })

    it('accepts SITE_URL as an origin only', () => {
      expect(parseEnv({ ...BASE, SITE_URL: 'https://fe.vercel.app' }).SITE_URL).toBe(
        'https://fe.vercel.app',
      )
      expect(() => parseEnv({ ...BASE, SITE_URL: 'https://fe.vercel.app/x' })).toThrowError(
        /SITE_URL/,
      )
    })

    it('allows no Upstash keys outside production', () => {
      const parsed = parseEnv({ ...BASE, UPSTASH_REDIS_REST_URL: '', UPSTASH_REDIS_REST_TOKEN: '' })

      expect(parsed.UPSTASH_REDIS_REST_URL).toBeUndefined()
    })

    it('requires both Upstash keys when one is set', () => {
      expect(() =>
        parseEnv({ ...BASE, UPSTASH_REDIS_REST_URL: UPSTASH.UPSTASH_REDIS_REST_URL }),
      ).toThrowError(/UPSTASH_REDIS_REST_TOKEN/)
      expect(() => parseEnv({ ...BASE, UPSTASH_REDIS_REST_TOKEN: 'token' })).toThrowError(
        /UPSTASH_REDIS_REST_URL/,
      )
    })

    it('requires the Upstash pair in production', () => {
      expect(() => parseEnv({ ...BASE, NODE_ENV: 'production' })).toThrowError(
        /required in production/,
      )
      const productionExtras = {
        CORS_ORIGINS: 'https://www.jesi.id',
        CLIENT_IP_HEADER: 'x-real-ip',
        CLOUDINARY_CLOUD_NAME: 'demo-cloud',
        CLOUDINARY_API_KEY: '123456789012345',
        CLOUDINARY_API_SECRET: 'secret-value',
        TURNSTILE_ENABLED: 'true',
        TURNSTILE_SECRET_KEY: 'secret',
        RESEND_API_KEY: 're_test',
        MAIL_FROM: 'noreply@example.id',
        INQUIRY_NOTIFY_TO: 'owner@example.id',
        CRON_SECRET: CRON,
      }

      expect(
        parseEnv({ ...BASE, ...UPSTASH, ...productionExtras, NODE_ENV: 'production' }).NODE_ENV,
      ).toBe('production')
    })
  })

  describe('Turnstile and mail', () => {
    const MAIL = {
      RESEND_API_KEY: 're_test',
      MAIL_FROM: 'Jesi Laundry <noreply@example.id>',
      INQUIRY_NOTIFY_TO: 'owner@example.id',
    }
    const PRODUCTION = {
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://www.jesi.id',
      CLIENT_IP_HEADER: 'x-real-ip',
      UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'token',
      CLOUDINARY_CLOUD_NAME: 'demo-cloud',
      CLOUDINARY_API_KEY: '123456789012345',
      CLOUDINARY_API_SECRET: 'secret-value',
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: 'secret',
      CRON_SECRET: CRON,
      ...MAIL,
    }

    it('enables Turnstile by default, which then needs a secret', () => {
      expect(() => parseEnv({ ...BASE, TURNSTILE_ENABLED: undefined })).toThrowError(
        /TURNSTILE_SECRET_KEY/,
      )
      expect(() => parseEnv({ ...BASE, TURNSTILE_ENABLED: '' })).toThrowError(
        /TURNSTILE_SECRET_KEY/,
      )
      expect(
        parseEnv({ ...BASE, TURNSTILE_ENABLED: undefined, TURNSTILE_SECRET_KEY: 'secret' })
          .TURNSTILE_ENABLED,
      ).toBe(true)
    })

    it('needs no secret when disabled outside production', () => {
      expect(parseEnv({ ...BASE, TURNSTILE_ENABLED: 'false' }).TURNSTILE_ENABLED).toBe(false)
    })

    it('rejects an unreadable TURNSTILE_ENABLED', () => {
      expect(() => parseEnv({ ...BASE, TURNSTILE_ENABLED: 'maybe' })).toThrowError(
        /TURNSTILE_ENABLED/,
      )
    })

    it('allows no mail configuration outside production', () => {
      const parsed = parseEnv({ ...BASE, RESEND_API_KEY: '', MAIL_FROM: '', INQUIRY_NOTIFY_TO: '' })

      expect(parsed.RESEND_API_KEY).toBeUndefined()
      expect(parsed.INQUIRY_NOTIFY_TO).toBeUndefined()
    })

    it('requires the sender and recipient once a Resend key is set', () => {
      expect(() => parseEnv({ ...BASE, RESEND_API_KEY: 're_test' })).toThrowError(
        /MAIL_FROM[\s\S]*INQUIRY_NOTIFY_TO/,
      )
    })

    it('parses MAIL_FROM and the recipient list', () => {
      const parsed = parseEnv({
        ...BASE,
        ...MAIL,
        INQUIRY_NOTIFY_TO: ' Owner@Example.ID , staff@example.id ',
      })

      expect(parsed.MAIL_FROM).toBe('Jesi Laundry <noreply@example.id>')
      expect(parsed.INQUIRY_NOTIFY_TO).toEqual(['owner@example.id', 'staff@example.id'])
    })

    it.each(['no-at-sign', 'Name <broken', 'a@b.id\nBcc: x@y.id'])(
      'rejects MAIL_FROM %j',
      (from) => {
        expect(() => parseEnv({ ...BASE, ...MAIL, MAIL_FROM: from })).toThrowError(/MAIL_FROM/)
      },
    )

    it('rejects more than five recipients or invalid emails', () => {
      const six = Array.from({ length: 6 }, (_v, i) => `u${i}@example.id`).join(',')

      expect(() => parseEnv({ ...BASE, ...MAIL, INQUIRY_NOTIFY_TO: six })).toThrowError(
        /INQUIRY_NOTIFY_TO/,
      )
      expect(() => parseEnv({ ...BASE, ...MAIL, INQUIRY_NOTIFY_TO: 'nope' })).toThrowError(
        /INQUIRY_NOTIFY_TO/,
      )
    })

    it('accepts a complete production configuration', () => {
      expect(parseEnv({ ...BASE, ...PRODUCTION }).NODE_ENV).toBe('production')
    })

    it('refuses to disable Turnstile in production', () => {
      expect(() => parseEnv({ ...BASE, ...PRODUCTION, TURNSTILE_ENABLED: 'false' })).toThrowError(
        /TURNSTILE_ENABLED: Must be true in production/,
      )
    })

    it.each(['RESEND_API_KEY', 'MAIL_FROM', 'INQUIRY_NOTIFY_TO', 'TURNSTILE_SECRET_KEY'])(
      'requires %s in production',
      (key) => {
        expect(() => parseEnv({ ...BASE, ...PRODUCTION, [key]: undefined })).toThrowError(
          new RegExp(key),
        )
      },
    )
  })

  describe('admin session cookie settings', () => {
    it('defaults to a 7-day lax cookie named jl_session without a domain', () => {
      const parsed = parseEnv(BASE)

      expect(parsed.SESSION_COOKIE_NAME).toBe('jl_session')
      expect(parsed.SESSION_TTL_DAYS).toBe(7)
      expect(parsed.COOKIE_SAMESITE).toBe('lax')
      expect(parsed.COOKIE_DOMAIN).toBeUndefined()
    })

    it('treats empty values as unset', () => {
      const parsed = parseEnv({
        ...BASE,
        SESSION_COOKIE_NAME: '',
        SESSION_TTL_DAYS: '',
        COOKIE_SAMESITE: '',
        COOKIE_DOMAIN: '',
      })

      expect(parsed).toMatchObject({
        SESSION_COOKIE_NAME: 'jl_session',
        SESSION_TTL_DAYS: 7,
        COOKIE_SAMESITE: 'lax',
      })
    })

    it('accepts custom values', () => {
      const parsed = parseEnv({
        ...BASE,
        SESSION_COOKIE_NAME: 'admin-session',
        SESSION_TTL_DAYS: '14',
        COOKIE_SAMESITE: 'none',
        COOKIE_DOMAIN: '.example.id',
      })

      expect(parsed).toMatchObject({
        SESSION_COOKIE_NAME: 'admin-session',
        SESSION_TTL_DAYS: 14,
        COOKIE_SAMESITE: 'none',
        COOKIE_DOMAIN: '.example.id',
      })
    })

    it.each([
      ['SESSION_COOKIE_NAME', 'bad name;'],
      ['SESSION_COOKIE_NAME', 'x'.repeat(65)],
      ['SESSION_TTL_DAYS', '0'],
      ['SESSION_TTL_DAYS', '31'],
      ['SESSION_TTL_DAYS', '1.5'],
      ['SESSION_TTL_DAYS', 'abc'],
      ['COOKIE_SAMESITE', 'strict'],
      ['COOKIE_DOMAIN', 'localhost'],
      ['COOKIE_DOMAIN', 'https://example.id'],
      ['COOKIE_DOMAIN', 'a b.example.id'],
    ])('rejects %s=%j', (key, value) => {
      expect(() => parseEnv({ ...BASE, [key]: value })).toThrowError(new RegExp(key))
    })
  })

  describe('Cloudinary', () => {
    const CLOUD = {
      CLOUDINARY_CLOUD_NAME: 'demo-cloud',
      CLOUDINARY_API_KEY: '123456789012345',
      CLOUDINARY_API_SECRET: 'secret-value',
    }
    const PRODUCTION = {
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://www.jesi.id',
      CLIENT_IP_HEADER: 'x-real-ip',
      UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'token',
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: 'secret',
      RESEND_API_KEY: 're_test',
      MAIL_FROM: 'noreply@example.id',
      INQUIRY_NOTIFY_TO: 'owner@example.id',
      CRON_SECRET: CRON,
    }

    it('is optional outside production and the folder defaults to jesi-laundry', () => {
      const parsed = parseEnv(BASE)

      expect(parsed.CLOUDINARY_CLOUD_NAME).toBeUndefined()
      expect(parsed.CLOUDINARY_FOLDER).toBe('jesi-laundry')
    })

    it('treats empty values as unset', () => {
      const parsed = parseEnv({
        ...BASE,
        CLOUDINARY_CLOUD_NAME: '',
        CLOUDINARY_API_KEY: '',
        CLOUDINARY_API_SECRET: '',
        CLOUDINARY_FOLDER: '',
      })

      expect(parsed.CLOUDINARY_API_KEY).toBeUndefined()
      expect(parsed.CLOUDINARY_FOLDER).toBe('jesi-laundry')
    })

    it('accepts the three credentials together', () => {
      expect(parseEnv({ ...BASE, ...CLOUD })).toMatchObject(CLOUD)
    })

    it.each(Object.keys(CLOUD))('requires the other credentials when only %s is set', (key) => {
      const only = { [key]: CLOUD[key as keyof typeof CLOUD] }
      const missing = Object.keys(CLOUD).filter((name) => name !== key)

      const attempt = () => parseEnv({ ...BASE, ...only })

      expect(attempt).toThrowError(new RegExp(missing[0] ?? ''))
      expect(attempt).toThrowError(new RegExp(missing[1] ?? ''))
    })

    it.each(['team/uploads', 'jesi-laundry', 'a_b-c'])('accepts the folder %s', (folder) => {
      expect(parseEnv({ ...BASE, CLOUDINARY_FOLDER: folder }).CLOUDINARY_FOLDER).toBe(folder)
    })

    it.each(['/leading', 'trailing/', 'a//b', 'a/../b', 'has space', 'x'.repeat(101)])(
      'rejects the folder %j',
      (folder) => {
        expect(() => parseEnv({ ...BASE, CLOUDINARY_FOLDER: folder })).toThrowError(
          /CLOUDINARY_FOLDER/,
        )
      },
    )

    it('rejects an unsafe cloud name', () => {
      expect(() =>
        parseEnv({ ...BASE, ...CLOUD, CLOUDINARY_CLOUD_NAME: 'bad name/..' }),
      ).toThrowError(/CLOUDINARY_CLOUD_NAME/)
    })

    it('requires the credentials in production', () => {
      expect(() => parseEnv({ ...BASE, ...PRODUCTION })).toThrowError(/required in production/)
      expect(parseEnv({ ...BASE, ...PRODUCTION, ...CLOUD }).NODE_ENV).toBe('production')
    })
  })

  describe('cleanup cron and retention', () => {
    it('defaults to 30 days for spam and 365 days for closed inquiries, with no cron secret', () => {
      const parsed = parseEnv(BASE)

      expect(parsed.INQUIRY_RETENTION_SPAM_DAYS).toBe(30)
      expect(parsed.INQUIRY_RETENTION_CLOSED_DAYS).toBe(365)
      expect(parsed.CRON_SECRET).toBeUndefined()
      expect(
        parseEnv({ ...BASE, INQUIRY_RETENTION_SPAM_DAYS: '' }).INQUIRY_RETENTION_SPAM_DAYS,
      ).toBe(30)
    })

    it('accepts custom retention days and a cron secret of 32+ characters', () => {
      const parsed = parseEnv({
        ...BASE,
        INQUIRY_RETENTION_SPAM_DAYS: '7',
        INQUIRY_RETENTION_CLOSED_DAYS: '180',
        CRON_SECRET: CRON,
      })

      expect(parsed).toMatchObject({
        INQUIRY_RETENTION_SPAM_DAYS: 7,
        INQUIRY_RETENTION_CLOSED_DAYS: 180,
        CRON_SECRET: CRON,
      })
    })

    it.each([
      ['INQUIRY_RETENTION_SPAM_DAYS', '0'],
      ['INQUIRY_RETENTION_SPAM_DAYS', '-5'],
      ['INQUIRY_RETENTION_SPAM_DAYS', '1.5'],
      ['INQUIRY_RETENTION_SPAM_DAYS', 'soon'],
      ['INQUIRY_RETENTION_CLOSED_DAYS', '3651'],
      ['CRON_SECRET', 'short'],
    ])('rejects %s=%s', (key, value) => {
      expect(() => parseEnv({ ...BASE, [key]: value })).toThrowError(new RegExp(key))
    })

    it('requires the cron secret in production', () => {
      const production = {
        ...BASE,
        NODE_ENV: 'production',
        CORS_ORIGINS: 'https://www.jesi.id',
        CLIENT_IP_HEADER: 'x-real-ip',
        UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
        UPSTASH_REDIS_REST_TOKEN: 'token',
        CLOUDINARY_CLOUD_NAME: 'demo-cloud',
        CLOUDINARY_API_KEY: '123456789012345',
        CLOUDINARY_API_SECRET: 'secret-value',
        TURNSTILE_ENABLED: 'true',
        TURNSTILE_SECRET_KEY: 'secret',
        RESEND_API_KEY: 're_test',
        MAIL_FROM: 'noreply@example.id',
        INQUIRY_NOTIFY_TO: 'owner@example.id',
      }

      expect(() => parseEnv(production)).toThrowError(/CRON_SECRET: Required in production/)
      expect(parseEnv({ ...production, CRON_SECRET: CRON }).CRON_SECRET).toBe(CRON)
    })
  })

  describe('CORS_ORIGINS in production', () => {
    const production = {
      ...BASE,
      NODE_ENV: 'production',
      CLIENT_IP_HEADER: 'x-real-ip',
      UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'token',
      CLOUDINARY_CLOUD_NAME: 'demo-cloud',
      CLOUDINARY_API_KEY: '123456789012345',
      CLOUDINARY_API_SECRET: 'secret-value',
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: 'secret',
      RESEND_API_KEY: 're_test',
      MAIL_FROM: 'noreply@example.id',
      INQUIRY_NOTIFY_TO: 'owner@example.id',
      CRON_SECRET: CRON,
    }

    it('accepts https origins of a real frontend', () => {
      const parsed = parseEnv({
        ...production,
        CORS_ORIGINS: 'https://www.jesi.id, https://jesi-laundry.vercel.app',
      })

      expect(parsed.CORS_ORIGINS).toEqual([
        'https://www.jesi.id',
        'https://jesi-laundry.vercel.app',
      ])
    })

    it.each([
      ['an http origin', 'http://www.jesi.id', /must use https in production/],
      ['http://localhost', 'http://localhost:5173', /must use https in production/],
      ['https://localhost', 'https://localhost:5173', /local address/],
      ['https://127.0.0.1', 'https://127.0.0.1:8443', /local address/],
      ['another 127.x address', 'https://127.1.2.3', /local address/],
      ['an IPv6 loopback', 'https://[::1]:5173', /local address/],
      ['0.0.0.0', 'https://0.0.0.0:5173', /local address/],
      ['a *.localhost name', 'https://app.localhost', /local address/],
    ])('refuses %s', (_case, origins, message) => {
      expect(() => parseEnv({ ...production, CORS_ORIGINS: origins })).toThrowError(message)
    })

    it('refuses a list in which only one origin is a leftover from development', () => {
      expect(() =>
        parseEnv({ ...production, CORS_ORIGINS: 'https://www.jesi.id,http://localhost:5173' }),
      ).toThrowError(/CORS_ORIGINS: http:\/\/localhost:5173 must use https/)
    })

    it('still allows http and localhost outside production (development and tests)', () => {
      expect(parseEnv({ ...BASE, CORS_ORIGINS: 'http://localhost:5173' }).CORS_ORIGINS).toEqual([
        'http://localhost:5173',
      ])
      expect(
        parseEnv({ ...BASE, NODE_ENV: 'test', CORS_ORIGINS: 'http://127.0.0.1:5173' }).NODE_ENV,
      ).toBe('test')
    })
  })

  describe('CLIENT_IP_HEADER', () => {
    const production = {
      ...BASE,
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://www.jesi.id',
      UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'token',
      CLOUDINARY_CLOUD_NAME: 'demo-cloud',
      CLOUDINARY_API_KEY: '123456789012345',
      CLOUDINARY_API_SECRET: 'secret-value',
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: 'secret',
      RESEND_API_KEY: 're_test',
      MAIL_FROM: 'noreply@example.id',
      INQUIRY_NOTIFY_TO: 'owner@example.id',
      CRON_SECRET: CRON,
    }

    it('is unset by default, which means "auto" (development and tests)', () => {
      expect(parseEnv(BASE).CLIENT_IP_HEADER).toBeUndefined()
      expect(parseEnv({ ...BASE, CLIENT_IP_HEADER: '' }).CLIENT_IP_HEADER).toBeUndefined()
    })

    it.each(['auto', 'x-real-ip', 'x-forwarded-for', 'x-vercel-forwarded-for', 'socket'])(
      'accepts %s outside production',
      (value) => {
        expect(parseEnv({ ...BASE, CLIENT_IP_HEADER: value }).CLIENT_IP_HEADER).toBe(value)
      },
    )

    it.each(['X-Real-IP', 'cf-connecting-ip', 'forwarded', 'true', '1.2.3.4'])(
      'rejects %s: only the listed headers are allowed',
      (value) => {
        expect(() => parseEnv({ ...BASE, CLIENT_IP_HEADER: value })).toThrowError(
          /CLIENT_IP_HEADER/,
        )
      },
    )

    it.each(['x-real-ip', 'x-forwarded-for', 'x-vercel-forwarded-for', 'socket'])(
      'accepts %s in production',
      (value) => {
        expect(parseEnv({ ...production, CLIENT_IP_HEADER: value }).CLIENT_IP_HEADER).toBe(value)
      },
    )

    it('must be named in production: there is no default, because the right header is measured', () => {
      expect(() => parseEnv({ ...production, CLIENT_IP_HEADER: undefined })).toThrowError(
        /CLIENT_IP_HEADER: Required in production/,
      )
      expect(() => parseEnv({ ...production, CLIENT_IP_HEADER: '' })).toThrowError(
        /CLIENT_IP_HEADER: Required in production/,
      )
    })

    it('cannot be "auto" in production', () => {
      expect(() => parseEnv({ ...production, CLIENT_IP_HEADER: 'auto' })).toThrowError(
        /"auto" is for development only/,
      )
    })
  })
})
