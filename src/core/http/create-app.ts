import cors from 'cors'
import express, { json, type Express, type Router } from 'express'
import helmet from 'helmet'
import { env } from '../../config/env.js'
import { createAuthModule, type AuthModule } from '../../modules/auth/index.js'
import { createInquiriesRouter } from '../../modules/inquiries/index.js'
import { healthPublicRouter } from '../../modules/health/index.js'
import { maintenanceInternalRouter } from '../../modules/maintenance/index.js'
import { createInstanceRateLimiter } from '../rate-limit/create-rate-limiter.js'
import type { RateLimiter } from '../rate-limit/rate-limiter.js'
import { errorHandler } from '../middleware/error-handler.js'
import { httpLogger } from '../middleware/http-logger.js'
import { notFound } from '../middleware/not-found.js'
import { requestId } from '../middleware/request-id.js'
import { noStore } from './cache.js'
import { createAdminRouter } from './create-admin-router.js'
import { createPublicRouter, PUBLIC_RATE_LIMIT } from './create-public-router.js'

interface CreateAppOptions {
  /** Replaces the public-API limiter (tests). */
  publicLimiter?: RateLimiter
  /** Replaces the inquiries router, e.g. with fake Turnstile and mail services (tests). */
  inquiriesRouter?: Router
  /** Replaces the auth module, e.g. with test limiters and a fixed clock (tests). */
  auth?: AuthModule
  /** Replaces the internal cron router, e.g. with a known secret and a fixed clock (tests). */
  internalRouter?: Router
  /** Replaces the admin media router, e.g. with a fake Cloudinary (tests). */
  mediaAdminRouter?: Router
}

const ADMIN_PREFIX = '/api/v1/admin'

function isAdminPath(url: string | undefined): boolean {
  return (
    url !== undefined &&
    (url === ADMIN_PREFIX ||
      url.startsWith(`${ADMIN_PREFIX}/`) ||
      url.startsWith(`${ADMIN_PREFIX}?`))
  )
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express()
  app.disable('x-powered-by')

  app.use(requestId)
  app.use(httpLogger)
  app.use(helmet())
  // The allowlist is the same everywhere, but cookies (credentials) are allowed on admin routes only.
  app.use(
    cors((req, callback) => {
      callback(null, { origin: env.CORS_ORIGINS, credentials: isAdminPath(req.url) })
    }),
  )
  app.use(json({ limit: '100kb' }))
  app.use(noStore)

  app.use('/api/v1', healthPublicRouter)
  // Cron routes: authenticated by CRON_SECRET, outside the public limiter and cache.
  app.use('/api/v1/internal', options.internalRouter ?? maintenanceInternalRouter)
  // Admin goes before the public router, whose cache headers must never apply to admin responses.
  app.use(
    '/api/v1/admin',
    createAdminRouter(options.auth ?? createAuthModule(), options.mediaAdminRouter),
  )
  app.use(
    '/api/v1',
    createPublicRouter(
      options.publicLimiter ?? createInstanceRateLimiter({ name: 'public', ...PUBLIC_RATE_LIMIT }),
      options.inquiriesRouter ?? createInquiriesRouter(),
    ),
  )

  app.use(notFound)
  app.use(errorHandler)
  return app
}
