import type { RequestHandler } from 'express'
import type { AdminRoleName } from '../auth/auth-context.js'
import { ForbiddenError, UnauthenticatedError } from '../errors/app-error.js'

/** Place after requireAuth. OWNER can do everything the spec gives to EDITOR only if listed here. */
export function requireRole(...roles: AdminRoleName[]): RequestHandler {
  return (_req, res, next) => {
    const auth = res.locals.auth
    if (auth === undefined) {
      next(new UnauthenticatedError())
      return
    }
    if (!roles.includes(auth.user.role)) {
      next(new ForbiddenError())
      return
    }
    next()
  }
}
