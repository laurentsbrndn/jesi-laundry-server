import { describe, expect, it } from 'vitest'
import { parseEnv } from './env.js'

const BASE = {
  CORS_ORIGINS: 'http://localhost:5173',
  DATABASE_URL: 'postgresql://user:pass@ep-x-pooler.region.aws.neon.tech/neondb?sslmode=require',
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
    })
  })

  it('coerces PORT to a number', () => {
    expect(parseEnv({ ...BASE, PORT: '4000' }).PORT).toBe(4000)
  })

  it('lists every missing or invalid key in a single error', () => {
    expect(() => parseEnv({ NODE_ENV: 'staging', LOG_LEVEL: 'loud', PORT: 'abc' })).toThrowError(
      /NODE_ENV[\s\S]*LOG_LEVEL[\s\S]*CORS_ORIGINS[\s\S]*PORT[\s\S]*DATABASE_URL/,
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
})
