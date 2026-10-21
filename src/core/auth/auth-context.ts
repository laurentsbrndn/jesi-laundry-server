import type { Response } from 'express'
import { UnauthenticatedError } from '../errors/app-error.js'

export type AdminRoleName = 'OWNER' | 'EDITOR'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: AdminRoleName
}

/** What requireAuth leaves in res.locals.auth for the handlers behind it. */
export interface AuthContext {
  user: AuthUser
  sessionId: string
  /** Epoch milliseconds when the session ends. */
  expiresAt: number
}

/** The authenticated admin; throws 401 when the route was mounted without requireAuth. */
export function getAuth(res: Response): AuthContext {
  const auth = res.locals.auth
  if (auth === undefined) throw new UnauthenticatedError()
  return auth
}
