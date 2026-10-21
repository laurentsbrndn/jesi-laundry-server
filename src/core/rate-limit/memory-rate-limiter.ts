import type { RateLimiter, RateLimitResult } from './rate-limiter.js'

interface MemoryRateLimiterOptions {
  limit: number
  windowMs: number
  now?: () => number
}

/**
 * Per-instance sliding window. Only for local development and tests: serverless instances do not
 * share memory, so production uses the Upstash limiter (spec §2).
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
