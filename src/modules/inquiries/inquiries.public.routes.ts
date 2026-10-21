import { Router } from 'express'
import type { Logger } from 'pino'
import { getClientIp } from '../../core/http/client-ip.js'
import { rateLimit } from '../../core/middleware/rate-limit.js'
import type { RateLimiter } from '../../core/rate-limit/rate-limiter.js'
import { hashIp } from '../../core/security/hash.js'
import type { InquiriesController } from './inquiries.controller.js'

interface InquiriesRoutesDeps {
  controller: InquiriesController
  /** 5 per hour per hashed IP; every attempt counts, including rejected ones. */
  limiter: RateLimiter
  logger: Logger
}

export function createInquiriesPublicRouter({
  controller,
  limiter,
  logger,
}: InquiriesRoutesDeps): Router {
  const router = Router()
  router.post(
    '/inquiries',
    rateLimit({
      limiter,
      key: (req) => `inquiries:${hashIp(getClientIp(req))}`,
      logger,
      failOpen: true,
    }),
    controller.validateCreate,
    controller.create,
  )
  return router
}
