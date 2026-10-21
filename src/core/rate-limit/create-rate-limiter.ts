import { env } from '../../config/env.js'
import { createMemoryRateLimiter } from './memory-rate-limiter.js'
import type { RateLimiter } from './rate-limiter.js'
import { createRedis, createUpstashRateLimiter } from './upstash-rate-limiter.js'

interface RateLimiterConfig {
  /** Namespaces the counters, e.g. "public". */
  name: string
  limit: number
  windowSeconds: number
}

/** Upstash when configured (required in production), otherwise the in-memory limiter. */
export function createRateLimiter({ name, limit, windowSeconds }: RateLimiterConfig): RateLimiter {
  if (env.UPSTASH_REDIS_REST_URL !== undefined && env.UPSTASH_REDIS_REST_TOKEN !== undefined) {
    return createUpstashRateLimiter({
      redis: createRedis(env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN),
      limit,
      windowSeconds,
      prefix: `jl:rl:${name}`,
    })
  }
  return createMemoryRateLimiter({ limit, windowMs: windowSeconds * 1000 })
}
