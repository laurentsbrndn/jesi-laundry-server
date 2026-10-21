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
      return { allowed: result.success, remaining: result.remaining, resetAt: result.reset }
    },
  }
}

export function createRedis(url: string, token: string): Redis {
  return new Redis({ url, token })
}
