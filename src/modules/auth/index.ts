import type { RequestHandler, Router } from 'express'
import { prisma } from '../../core/db/prisma.js'
import { runInTransaction, type DbTransaction } from '../../core/db/transaction.js'
import { logger } from '../../core/logger.js'
import { env } from '../../config/env.js'
import { createRequireAuth } from '../../core/middleware/require-auth.js'
import { createRateLimiter } from '../../core/rate-limit/create-rate-limiter.js'
import type { RateLimiter } from '../../core/rate-limit/rate-limiter.js'
import {
  getDummyPasswordHash,
  hashPassword,
  verifyPassword,
  warmDummyPasswordHash,
} from '../../core/security/password.js'
import { auditService } from '../audit/index.js'
import { cookieSettingsFromEnv, type SessionCookieSettings } from './auth.cookie.js'
import { createAuthController } from './auth.controller.js'
import { createAuthProtectedRouter, createAuthPublicRouter } from './auth.admin.routes.js'
import { createAuthRepository } from './auth.repository.js'
import { createAuthService } from './auth.service.js'

export const LOGIN_RATE_LIMIT = { limit: 5, windowSeconds: 15 * 60 } as const
export const PASSWORD_RATE_LIMIT = { limit: 5, windowSeconds: 15 * 60 } as const

export interface AuthOverrides {
  loginLimiter?: RateLimiter
  passwordLimiter?: RateLimiter
  clock?: () => Date
  cookie?: SessionCookieSettings
}

export interface AuthModule {
  /** Login and logout: no session needed. */
  publicRouter: Router
  /** `me` and password change: mount after `requireAuth`. */
  protectedRouter: Router
  /** Admin routes mounted after this need a valid session. */
  requireAuth: RequestHandler
}

/** Builds the auth module. Real services by default; limiters, clock, and cookie are replaceable. */
export function createAuthModule(overrides: AuthOverrides = {}): AuthModule {
  // Ready before the first login, so a failed login never pays for creating the dummy hash.
  warmDummyPasswordHash()
  const clock = overrides.clock ?? (() => new Date())
  const service = createAuthService({
    repository: createAuthRepository(prisma),
    audit: auditService,
    transaction: runInTransaction,
    passwords: { hash: hashPassword, verify: verifyPassword, dummyHash: getDummyPasswordHash },
    sessionTtlDays: env.SESSION_TTL_DAYS,
    clock,
    logger,
  })
  const controller = createAuthController({
    service,
    cookie: overrides.cookie ?? cookieSettingsFromEnv(),
    clock,
  })
  const routes = {
    controller,
    loginLimiter:
      overrides.loginLimiter ?? createRateLimiter({ name: 'login', ...LOGIN_RATE_LIMIT }),
    passwordLimiter:
      overrides.passwordLimiter ?? createRateLimiter({ name: 'password', ...PASSWORD_RATE_LIMIT }),
    logger,
  }
  return {
    publicRouter: createAuthPublicRouter(routes),
    protectedRouter: createAuthProtectedRouter(routes),
    requireAuth: createRequireAuth((req, res) => controller.authenticate(req, res)),
  }
}

/** Used by admin-users to sign a user out everywhere inside its own transaction. */
export const sessionRevoker = {
  revokeAll: (userId: string, tx: DbTransaction): Promise<void> =>
    createAuthRepository(prisma).deleteAllSessions(userId, tx),
}

export { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema } from './auth.schema.js'
