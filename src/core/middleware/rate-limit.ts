import type { Request, RequestHandler, Response } from 'express'
import type { Logger } from 'pino'
import { RateLimitedError } from '../errors/app-error.js'
import type { RateLimiter } from '../rate-limit/rate-limiter.js'

interface RateLimitOptions {
  limiter: RateLimiter
  /** Derives the counter key, e.g. from the hashed client IP. */
  key: (req: Request, res: Response) => string
  logger: Logger
  /** When the store is down: true lets the request through (default); false rejects with 429. */
  failOpen?: boolean
  now?: () => number
}

/**
 * Rejects with 429 + Retry-After once the limit is exceeded. By default it fails open when the store
 * is down, so a database outage never takes the public site offline; sensitive endpoints can opt out.
 */
export function rateLimit({
  limiter,
  key,
  logger,
  failOpen = true,
  now = Date.now,
}: RateLimitOptions): RequestHandler {
  return async (req, res, next) => {
    let allowed: boolean
    let resetAt: number
    try {
      const result = await limiter.limit(key(req, res))
      allowed = result.allowed
      resetAt = result.resetAt
    } catch (error) {
      logger.warn({ err: error }, 'Rate limiter unavailable')
      allowed = failOpen
      resetAt = now() + 60_000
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
