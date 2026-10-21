import type { Redis } from '@upstash/redis'
import { beforeEach, describe, expect, it, vi } from 'vitest'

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
})
