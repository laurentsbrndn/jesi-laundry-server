import express from 'express'
import { pino } from 'pino'
import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { errorHandler } from '../middleware/error-handler.js'
import { rateLimit } from '../middleware/rate-limit.js'
import { requestId } from '../middleware/request-id.js'
import { createPostgresRateLimiter } from './postgres-rate-limiter.js'

type UpsertArgs = {
  where: { key: string }
  create: { key: string; count: number; expiresAt: Date }
  update: { count: { increment: number } }
}

/** An in-memory stand-in with the upsert semantics of the counter table. */
function fakeDb() {
  const rows = new Map<string, number>()
  const upsert = vi.fn((args: UpsertArgs) => {
    const next = (rows.get(args.where.key) ?? 0) + 1
    rows.set(args.where.key, next)
    return Promise.resolve({ count: next })
  })
  return { rows, upsert, db: { rateLimitCounter: { upsert } } as never }
}

describe('postgres rate limiter', () => {
  function build(now = { value: 1_000_000 }) {
    const { rows, upsert, db } = fakeDb()
    const limiter = createPostgresRateLimiter({
      db,
      name: 'login',
      limit: 3,
      windowSeconds: 60,
      now: () => now.value,
    })
    return { now, rows, upsert, limiter }
  }

  it('counts each hit with one upsert and reports the remaining count', async () => {
    const { limiter, upsert } = build()

    expect((await limiter.limit('a')).remaining).toBe(2)
    expect((await limiter.limit('a')).remaining).toBe(1)
    expect(await limiter.limit('a')).toMatchObject({ allowed: true, remaining: 0 })
    expect(upsert).toHaveBeenCalledTimes(3)
  })

  it('blocks over the limit and resets at the end of the fixed window', async () => {
    const { limiter } = build()
    for (let i = 0; i < 3; i += 1) await limiter.limit('a')

    const blocked = await limiter.limit('a')

    // 1_000_000 ms falls in the window that starts at 960_000 and ends at 1_020_000.
    expect(blocked).toEqual({ allowed: false, remaining: 0, resetAt: 1_020_000 })
  })

  it('starts a fresh count in the next window', async () => {
    const { limiter, now } = build()
    for (let i = 0; i < 5; i += 1) await limiter.limit('a')
    now.value = 1_020_000

    expect(await limiter.limit('a')).toEqual({ allowed: true, remaining: 2, resetAt: 1_080_000 })
  })

  it('keeps different keys and different limiter names apart', async () => {
    const { limiter, rows } = build()
    for (let i = 0; i < 4; i += 1) await limiter.limit('a')

    expect((await limiter.limit('b')).allowed).toBe(true)
    expect([...rows.keys()].sort()).toEqual(['login:a:960000', 'login:b:960000'])
  })

  it('stores the end of the window as the expiry of a new row', async () => {
    const { limiter, upsert } = build()

    await limiter.limit('a')

    expect(upsert.mock.calls[0]?.[0].create).toEqual({
      key: 'login:a:960000',
      count: 1,
      expiresAt: new Date(1_020_000),
    })
  })

  describe('when the database fails', () => {
    const logger = pino({ level: 'silent' })
    const failing = createPostgresRateLimiter({
      db: { rateLimitCounter: { upsert: () => Promise.reject(new Error('db down')) } } as never,
      name: 'x',
      limit: 5,
      windowSeconds: 60,
    })

    function app(failOpen: boolean) {
      const server = express()
      server.use(requestId)
      server.use(rateLimit({ limiter: failing, key: () => 'k', logger, failOpen }))
      server.get('/ping', (_req, res) => {
        res.json({ data: 'pong' })
      })
      server.use(errorHandler)
      return server
    }

    it('fails closed with 429 for login-style limits', async () => {
      expect((await request(app(false)).get('/ping')).status).toBe(429)
    })

    it('fails open for inquiry-style limits', async () => {
      expect((await request(app(true)).get('/ping')).status).toBe(200)
    })
  })
})
