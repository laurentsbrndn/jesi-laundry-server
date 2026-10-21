import cors from 'cors'
import express, { json, type Express, type Router } from 'express'
import helmet from 'helmet'
import { env } from '../../config/env.js'
import { createInquiriesRouter } from '../../modules/inquiries/index.js'
import { healthPublicRouter } from '../../modules/health/index.js'
import { createRateLimiter } from '../rate-limit/create-rate-limiter.js'
import type { RateLimiter } from '../rate-limit/rate-limiter.js'
import { errorHandler } from '../middleware/error-handler.js'
import { httpLogger } from '../middleware/http-logger.js'
import { notFound } from '../middleware/not-found.js'
import { requestId } from '../middleware/request-id.js'
import { noStore } from './cache.js'
import { createPublicRouter, PUBLIC_RATE_LIMIT } from './create-public-router.js'

interface CreateAppOptions {
  /** Replaces the public-API limiter (tests). */
  publicLimiter?: RateLimiter
  /** Replaces the inquiries router, e.g. with fake Turnstile and mail services (tests). */
  inquiriesRouter?: Router
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express()
  app.disable('x-powered-by')

  app.use(requestId)
  app.use(httpLogger)
  app.use(helmet())
  // Credentials are enabled per admin router in phase 5; cors adds `Vary: Origin` for the allowlist.
  app.use(cors({ origin: env.CORS_ORIGINS, credentials: false }))
  app.use(json({ limit: '100kb' }))
  app.use(noStore)

  app.use('/api/v1', healthPublicRouter)
  app.use(
    '/api/v1',
    createPublicRouter(
      options.publicLimiter ?? createRateLimiter({ name: 'public', ...PUBLIC_RATE_LIMIT }),
      options.inquiriesRouter ?? createInquiriesRouter(),
    ),
  )

  app.use(notFound)
  app.use(errorHandler)
  return app
}
