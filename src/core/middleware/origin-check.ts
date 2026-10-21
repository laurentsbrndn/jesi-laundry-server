import type { RequestHandler } from 'express'
import { ForbiddenError } from '../errors/app-error.js'

const STATE_CHANGING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * CSRF defence for admin routes (spec section 7): a state-changing request must carry an Origin that
 * is exactly one of the allowed origins. A missing or "null" Origin is rejected too. Safe methods pass.
 */
export function createOriginCheck(allowedOrigins: readonly string[]): RequestHandler {
  const allowed = new Set(allowedOrigins)
  return (req, _res, next) => {
    if (!STATE_CHANGING.has(req.method)) {
      next()
      return
    }
    const origin = req.get('origin')
    if (origin === undefined || !allowed.has(origin)) {
      next(new ForbiddenError('Origin not allowed'))
      return
    }
    next()
  }
}
