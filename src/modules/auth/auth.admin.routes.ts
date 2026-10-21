import { Router } from 'express'
import type { Logger } from 'pino'
import { getClientIp } from '../../core/http/client-ip.js'
import { rateLimit } from '../../core/middleware/rate-limit.js'
import type { RateLimiter } from '../../core/rate-limit/rate-limiter.js'
import { hashIp } from '../../core/security/hash.js'
import { type AuthController, validateChangePassword, validateLogin } from './auth.controller.js'

interface AuthRoutesDeps {
  controller: AuthController
  /** 5 per 15 minutes per hashed IP. Fails closed: with the store down, login is refused. */
  loginLimiter: RateLimiter
  /** 5 per 15 minutes per admin, so a stolen session cannot guess the current password. */
  passwordLimiter: RateLimiter
  logger: Logger
}

/** Routes that need no session. Mounted before requireAuth. */
export function createAuthPublicRouter({
  controller,
  loginLimiter,
  logger,
}: AuthRoutesDeps): Router {
  const router = Router()
  router.post(
    '/login',
    rateLimit({
      limiter: loginLimiter,
      key: (req) => `login:${hashIp(getClientIp(req))}`,
      logger,
      failOpen: false,
    }),
    validateLogin,
    controller.login,
  )
  // Tolerant on purpose: it clears the cookie even when the session is already gone.
  router.post('/logout', controller.logout)
  return router
}

/** Routes behind requireAuth. */
export function createAuthProtectedRouter({
  controller,
  passwordLimiter,
  logger,
}: AuthRoutesDeps): Router {
  const router = Router()
  router.get('/me', controller.me)
  router.patch(
    '/password',
    rateLimit({
      limiter: passwordLimiter,
      key: (_req, res) => `password:${res.locals.auth?.user.id ?? 'anonymous'}`,
      logger,
      failOpen: false,
    }),
    validateChangePassword,
    controller.changePassword,
  )
  return router
}
