import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import type { RateLimiter } from './rate-limiter.js'

interface UpstashRateLimiterOptions {
  redis: Redis
  limit: number
  windowSeconds: number
  prefix: string
}

/** Shared sliding window backed by Upstash Redis (REST, safe on serverless). */
export function createUpstashRateLimiter({
  redis,
  limit,
  windowSeconds,
  prefix,
}: UpstashRateLimiterOptions): RateLimiter {
  const ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
    prefix,
  })

  return {
    async limit(key) {
      const result = await ratelimit.limit(key)
      // After its own 5 s timeout the library answers "allowed" with reason "timeout" instead of
      // failing. That is a store failure, not a verdict, so it is raised here and the middleware's
      // failOpen policy applies: login and password change must stay closed while Redis is slow.
      if (result.reason === 'timeout') throw new Error('Upstash rate limit timed out')
      return { allowed: result.success, remaining: result.remaining, resetAt: result.reset }
    },
  }
}

export function createRedis(url: string, token: string): Redis {
  return new Redis({ url, token })
}
