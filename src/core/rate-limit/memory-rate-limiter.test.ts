import { describe, expect, it } from 'vitest'
import { createMemoryRateLimiter } from './memory-rate-limiter.js'

describe('memory rate limiter', () => {
  function build() {
    const clock = { now: 1_000_000 }
    const limiter = createMemoryRateLimiter({ limit: 3, windowMs: 60_000, now: () => clock.now })
    return { clock, limiter }
  }

  it('allows requests up to the limit and reports the remaining count', async () => {
    const { limiter } = build()

    expect((await limiter.limit('a')).remaining).toBe(2)
    expect((await limiter.limit('a')).remaining).toBe(1)
    expect(await limiter.limit('a')).toMatchObject({ allowed: true, remaining: 0 })
  })

  it('blocks the request over the limit and reports when to retry', async () => {
    const { clock, limiter } = build()
    for (let i = 0; i < 3; i += 1) await limiter.limit('a')
    clock.now += 10_000

    const blocked = await limiter.limit('a')

    expect(blocked).toEqual({ allowed: false, remaining: 0, resetAt: 1_000_000 + 60_000 })
  })

  it('does not count blocked requests against the window', async () => {
    const { clock, limiter } = build()
    for (let i = 0; i < 10; i += 1) await limiter.limit('a')
    clock.now += 60_001

    expect((await limiter.limit('a')).allowed).toBe(true)
  })

  it('slides: old hits expire one by one', async () => {
    const { clock, limiter } = build()
    await limiter.limit('a')
    clock.now += 30_000
    await limiter.limit('a')
    await limiter.limit('a')
    clock.now += 30_001

    expect((await limiter.limit('a')).allowed).toBe(true)
    expect((await limiter.limit('a')).allowed).toBe(false)
  })

  it('keeps separate counters per key', async () => {
    const { limiter } = build()
    for (let i = 0; i < 3; i += 1) await limiter.limit('a')

    expect((await limiter.limit('a')).allowed).toBe(false)
    expect((await limiter.limit('b')).allowed).toBe(true)
  })
})
