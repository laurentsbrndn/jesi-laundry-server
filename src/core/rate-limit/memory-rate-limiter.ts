import type { RateLimiter, RateLimitResult } from './rate-limiter.js'

interface MemoryRateLimiterOptions {
  limit: number
  windowMs: number
  now?: () => number
}

/**
 * Per-instance sliding window. Serverless instances do not share memory, so this is only a
 * best-effort brake (the public API) and never a guarantee (login and inquiries use Postgres).
 */
export function createMemoryRateLimiter({
  limit,
  windowMs,
  now = Date.now,
}: MemoryRateLimiterOptions): RateLimiter {
  const hits = new Map<string, number[]>()

  return {
    limit(key: string): Promise<RateLimitResult> {
      const current = now()
      const windowStart = current - windowMs
      const recent = (hits.get(key) ?? []).filter((time) => time > windowStart)

      if (recent.length >= limit) {
        hits.set(key, recent)
        const oldest = recent[0] ?? current
        return Promise.resolve({ allowed: false, remaining: 0, resetAt: oldest + windowMs })
      }

      recent.push(current)
      hits.set(key, recent)
      // Drop idle keys so the map stays bounded.
      if (hits.size > 10_000) {
        for (const [otherKey, times] of hits) {
          if ((times.at(-1) ?? 0) <= windowStart) hits.delete(otherKey)
        }
      }
      return Promise.resolve({
        allowed: true,
        remaining: limit - recent.length,
        resetAt: (recent[0] ?? current) + windowMs,
      })
    },
  }
}
