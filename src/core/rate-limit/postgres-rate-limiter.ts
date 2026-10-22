import type { PrismaClient } from '../../generated/prisma/client.js'
import type { RateLimiter } from './rate-limiter.js'

interface PostgresRateLimiterOptions {
  db: Pick<PrismaClient, 'rateLimitCounter'>
  /** Namespaces the counters, e.g. "login". */
  name: string
  limit: number
  windowSeconds: number
  now?: () => number
}

/**
 * Shared fixed window counted in Postgres, so every serverless instance sees the same numbers.
 * One hit is one atomic upsert (INSERT ... ON CONFLICT DO UPDATE count = count + 1) that returns the
 * new count: a single query, and concurrent requests can neither lose nor double-count a hit.
 * A fixed window lets a client send up to twice the limit around a window boundary; that is
 * accepted for brute-force protection and keeps the cost at one query per request.
 * Rejected requests are counted too, so the row stays small and a flood costs nothing extra.
 */
export function createPostgresRateLimiter({
  db,
  name,
  limit,
  windowSeconds,
  now = Date.now,
}: PostgresRateLimiterOptions): RateLimiter {
  const windowMs = windowSeconds * 1000

  return {
    async limit(key) {
      const windowStart = Math.floor(now() / windowMs) * windowMs
      const resetAt = windowStart + windowMs
      const bucket = `${name}:${key}:${windowStart}`
      const row = await db.rateLimitCounter.upsert({
        where: { key: bucket },
        create: { key: bucket, count: 1, expiresAt: new Date(resetAt) },
        update: { count: { increment: 1 } },
        select: { count: true },
      })
      return {
        allowed: row.count <= limit,
        remaining: Math.max(0, limit - row.count),
        resetAt,
      }
    },
  }
}
