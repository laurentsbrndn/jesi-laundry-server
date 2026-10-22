import type { Router } from 'express'
import { env } from '../../config/env.js'
import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import {
  createDisabledTurnstileVerifier,
  createTurnstileVerifier,
  type TurnstileVerifier,
} from '../../core/bot/turnstile.js'
import { createVercelBackgroundRunner, type BackgroundRunner } from '../../core/http/background.js'
import { logger } from '../../core/logger.js'
import { createMailer } from '../../core/mail/create-mailer.js'
import type { Mailer } from '../../core/mail/mailer.js'
import { createRateLimiter } from '../../core/rate-limit/create-rate-limiter.js'
import type { RateLimiter } from '../../core/rate-limit/rate-limiter.js'
import { auditService } from '../audit/index.js'
import { catalogService } from '../catalog/index.js'
import { outletsService } from '../outlets/index.js'
import { createInquiriesAdminController } from './inquiries.admin.controller.js'
import { createInquiriesAdminRepository } from './inquiries.admin.repository.js'
import { createInquiriesAdminRouter } from './inquiries.admin.routes.js'
import { createInquiriesAdminService } from './inquiries.admin.service.js'
import { createInquiriesController } from './inquiries.controller.js'
import { createInquiriesPublicRouter } from './inquiries.public.routes.js'
import { createInquiriesRepository } from './inquiries.repository.js'
import { createInquiriesService } from './inquiries.service.js'

export const INQUIRY_RATE_LIMIT = { limit: 5, windowSeconds: 60 * 60 } as const

export interface InquiriesOverrides {
  turnstile?: TurnstileVerifier
  /** `null` means "mail not configured". */
  mailer?: Mailer | null
  background?: BackgroundRunner
  limiter?: RateLimiter
  clock?: () => Date
}

function defaultTurnstile(): TurnstileVerifier {
  if (!env.TURNSTILE_ENABLED) return createDisabledTurnstileVerifier()
  // env.ts guarantees the secret while Turnstile is enabled.
  if (env.TURNSTILE_SECRET_KEY === undefined) throw new Error('TURNSTILE_SECRET_KEY is missing')
  return createTurnstileVerifier({ secret: env.TURNSTILE_SECRET_KEY, logger })
}

/** Builds the inquiries router. Real services by default; every external service is replaceable. */
export function createInquiriesRouter(overrides: InquiriesOverrides = {}): Router {
  const clock = overrides.clock ?? (() => new Date())
  const service = createInquiriesService({
    repository: createInquiriesRepository(prisma),
    turnstile: overrides.turnstile ?? defaultTurnstile(),
    mailer: overrides.mailer === undefined ? createMailer() : overrides.mailer,
    notifyTo: env.INQUIRY_NOTIFY_TO ?? [],
    background: overrides.background ?? createVercelBackgroundRunner(),
    lookups: {
      serviceIdBySlug: (slug) => catalogService.findPublicServiceId(slug),
      outletIdBySlug: (slug) => outletsService.findPublicOutletId(slug),
    },
    clock,
    logger,
  })
  return createInquiriesPublicRouter({
    controller: createInquiriesController(service, clock),
    limiter: overrides.limiter ?? createRateLimiter({ name: 'inquiries', ...INQUIRY_RATE_LIMIT }),
    logger,
  })
}

export const inquiriesAdminRouter = createInquiriesAdminRouter(
  createInquiriesAdminController(
    createInquiriesAdminService({
      repository: createInquiriesAdminRepository(prisma),
      audit: auditService,
      transaction: runInTransaction,
    }),
  ),
)
