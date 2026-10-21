import type { Request, RequestHandler, Response } from 'express'
import type { AuthContext } from '../auth/auth-context.js'
import { UnauthenticatedError } from '../errors/app-error.js'

export type Authenticate = (req: Request, res: Response) => Promise<AuthContext | null>

/**
 * Admin routes behind this need a valid session. `authenticate` is injected (by the auth module) so
 * core never imports a module; it may set or clear the session cookie on the response.
 */
export function createRequireAuth(authenticate: Authenticate): RequestHandler {
  return async (req, res, next) => {
    const auth = await authenticate(req, res)
    if (auth === null) {
      next(new UnauthenticatedError())
      return
    }
    res.locals.auth = auth
    next()
  }
}
