import { describe, expect, it } from 'vitest'
import { parseEnv } from './env.js'

describe('parseEnv', () => {
  it('applies defaults and splits and trims CORS_ORIGINS', () => {
    expect(parseEnv({ CORS_ORIGINS: ' http://localhost:5173 , https://fe.vercel.app ,' })).toEqual({
      NODE_ENV: 'development',
      LOG_LEVEL: 'info',
      CORS_ORIGINS: ['http://localhost:5173', 'https://fe.vercel.app'],
      PORT: 3000,
    })
  })

  it('coerces PORT to a number', () => {
    expect(parseEnv({ CORS_ORIGINS: 'http://localhost:5173', PORT: '4000' }).PORT).toBe(4000)
  })

  it('lists every missing or invalid key in a single error', () => {
    expect(() => parseEnv({ NODE_ENV: 'staging', LOG_LEVEL: 'loud', PORT: 'abc' })).toThrowError(
      /NODE_ENV[\s\S]*LOG_LEVEL[\s\S]*CORS_ORIGINS[\s\S]*PORT/,
    )
  })

  it.each([
    ['trailing slash', 'https://fe.vercel.app/'],
    ['path', 'https://fe.vercel.app/admin'],
    ['non-http scheme', 'ftp://fe.vercel.app'],
    ['not a URL', 'localhost:5173'],
    ['empty list', ' , '],
  ])('rejects CORS_ORIGINS with %s', (_case, value) => {
    expect(() => parseEnv({ CORS_ORIGINS: value })).toThrowError(/CORS_ORIGINS/)
  })
})
