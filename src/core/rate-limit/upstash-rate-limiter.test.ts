import type { Redis } from '@upstash/redis'
import express from 'express'
import { pino } from 'pino'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { errorHandler } from '../middleware/error-handler.js'
import { rateLimit } from '../middleware/rate-limit.js'
import { requestId } from '../middleware/request-id.js'

const limit = vi.fn()
const slidingWindow = vi.fn((tokens: number, window: string) => ({ tokens, window }))
const constructed = vi.fn()

vi.mock('@upstash/ratelimit', () => ({
  Ratelimit: Object.assign(
    class {
      constructor(options: unknown) {
        constructed(options)
      }
      limit = limit
    },
    { slidingWindow },
  ),
}))

const { createUpstashRateLimiter } = await import('./upstash-rate-limiter.js')

describe('upstash rate limiter', () => {
  const redis = {} as Redis

  beforeEach(() => {
    limit.mockReset()
    constructed.mockClear()
  })

  it('configures a sliding window with the given limit, window, and prefix', () => {
    createUpstashRateLimiter({ redis, limit: 300, windowSeconds: 60, prefix: 'jl:rl:public' })

    expect(slidingWindow).toHaveBeenCalledWith(300, '60 s')
    expect(constructed).toHaveBeenCalledWith(
      expect.objectContaining({ redis, prefix: 'jl:rl:public' }),
    )
  })

  it('maps the Upstash result to the RateLimiter result', async () => {
    limit.mockResolvedValue({ success: true, remaining: 41, reset: 1234 })
    const limiter = createUpstashRateLimiter({ redis, limit: 300, windowSeconds: 60, prefix: 'p' })

    await expect(limiter.limit('key')).resolves.toEqual({
      allowed: true,
      remaining: 41,
      resetAt: 1234,
    })
    expect(limit).toHaveBeenCalledWith('key')
  })

  it('reports a rejection', async () => {
    limit.mockResolvedValue({ success: false, remaining: 0, reset: 99 })
    const limiter = createUpstashRateLimiter({ redis, limit: 300, windowSeconds: 60, prefix: 'p' })

    expect((await limiter.limit('key')).allowed).toBe(false)
  })

  it('propagates store errors so the middleware can fail open', async () => {
    limit.mockRejectedValue(new Error('redis down'))
    const limiter = createUpstashRateLimiter({ redis, limit: 300, windowSeconds: 60, prefix: 'p' })

    await expect(limiter.limit('key')).rejects.toThrowError('redis down')
  })

  describe('when Redis does not answer in time (the library resolves success with reason "timeout")', () => {
    const timeout = { success: true, limit: 0, remaining: 0, reset: 0, reason: 'timeout' }

    it('raises it as a store failure instead of reporting "allowed"', async () => {
      limit.mockResolvedValue(timeout)
      const limiter = createUpstashRateLimiter({ redis, limit: 5, windowSeconds: 900, prefix: 'p' })

      await expect(limiter.limit('key')).rejects.toThrowError('timed out')
    })

    it('still reports other reasons as normal verdicts', async () => {
      limit.mockResolvedValue({ success: false, remaining: 0, reset: 5, reason: 'cacheBlock' })
      const limiter = createUpstashRateLimiter({ redis, limit: 5, windowSeconds: 900, prefix: 'p' })

      await expect(limiter.limit('key')).resolves.toMatchObject({ allowed: false })
    })

    function appWith(failOpen: boolean) {
      const limiter = createUpstashRateLimiter({ redis, limit: 5, windowSeconds: 900, prefix: 'p' })
      const app = express()
      app.use(requestId)
      app.use(
        rateLimit({
          limiter,
          key: () => 'k',
          logger: pino({ level: 'silent' }),
          failOpen,
          now: () => 1_000_000,
        }),
      )
      app.post('/login', (_req, res) => {
        res.json({ data: 'ok' })
      })
      app.use(errorHandler)
      return app
    }

    it('keeps a fail-closed endpoint (login, password change) closed: 429 with Retry-After', async () => {
      limit.mockResolvedValue(timeout)

      const res = await request(appWith(false)).post('/login')

      expect(res.status).toBe(429)
      expect(res.headers['retry-after']).toBe('60')
    })

    it('lets a fail-open endpoint (public API, contact form) through', async () => {
      limit.mockResolvedValue(timeout)

      const res = await request(appWith(true)).post('/login')

      expect(res.status).toBe(200)
    })
  })
})
