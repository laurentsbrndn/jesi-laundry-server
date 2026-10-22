import { prisma } from '../db/prisma.js'
import { createMemoryRateLimiter } from './memory-rate-limiter.js'
import { createPostgresRateLimiter } from './postgres-rate-limiter.js'
import type { RateLimiter } from './rate-limiter.js'

interface RateLimiterConfig {
  /** Namespaces the counters, e.g. "login". */
  name: string
  limit: number
  windowSeconds: number
}

/** Shared across all serverless instances, stored in Postgres. For limits that must hold. */
export function createRateLimiter({ name, limit, windowSeconds }: RateLimiterConfig): RateLimiter {
  return createPostgresRateLimiter({ db: prisma, name, limit, windowSeconds })
}

/**
 * Per instance, in memory, no query. Only a best-effort brake: serverless instances do not share
 * memory. For limits where one extra query per request is not worth it (the cacheable public API).
 */
export function createInstanceRateLimiter({
  limit,
  windowSeconds,
}: RateLimiterConfig): RateLimiter {
  return createMemoryRateLimiter({ limit, windowMs: windowSeconds * 1000 })
}
