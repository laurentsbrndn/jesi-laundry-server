import { createHash, timingSafeEqual } from 'node:crypto'
import type { RequestHandler } from 'express'
import { UnauthenticatedError } from '../errors/app-error.js'

const digest = (value: string) => createHash('sha256').update(value).digest()

/**
 * Guards the internal cron routes: `Authorization: Bearer <secret>`, as Vercel Cron sends it.
 * The comparison is constant-time (both sides are hashed to the same length first). When no secret is
 * configured the route is closed to everyone, and the answer never says which case it was.
 */
export function requireCronSecret(secret: string | undefined): RequestHandler {
  return (req, _res, next) => {
    const header = req.get('authorization')
    const match = header === undefined ? null : /^Bearer (\S+)$/i.exec(header)
    const token = match?.[1]
    if (
      secret === undefined ||
      token === undefined ||
      !timingSafeEqual(digest(token), digest(secret))
    ) {
      next(new UnauthenticatedError())
      return
    }
    next()
  }
}
