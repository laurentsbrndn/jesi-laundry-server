import type { Request, RequestHandler } from 'express'
import type { Logger } from 'pino'
import { RateLimitedError } from '../errors/app-error.js'
import type { RateLimiter } from '../rate-limit/rate-limiter.js'

interface RateLimitOptions {
  limiter: RateLimiter
  /** Derives the counter key, e.g. from the hashed client IP. */
  key: (req: Request) => string
  logger: Logger
  now?: () => number
}

/**
 * Rejects with 429 + Retry-After once the limit is exceeded. Fails open when the store is down, so a
 * Redis outage never takes the public site offline (the policy for write endpoints is set per phase).
 */
export function rateLimit({
  limiter,
  key,
  logger,
  now = Date.now,
}: RateLimitOptions): RequestHandler {
  return async (req, res, next) => {
    let allowed = true
    let resetAt = 0
    try {
      const result = await limiter.limit(key(req))
      allowed = result.allowed
      resetAt = result.resetAt
    } catch (error) {
      logger.warn({ err: error }, 'Rate limiter unavailable, allowing the request')
    }

    if (!allowed) {
      const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now()) / 1000))
      res.setHeader('Retry-After', String(retryAfterSeconds))
      next(new RateLimitedError())
      return
    }
    next()
  }
}
