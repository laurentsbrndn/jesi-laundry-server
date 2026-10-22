import { Router } from 'express'
import { catalogPublicRouter } from '../../modules/catalog/index.js'
import { faqsPublicRouter } from '../../modules/faqs/index.js'
import { galleryPublicRouter } from '../../modules/gallery/index.js'
import { outletsPublicRouter } from '../../modules/outlets/index.js'
import { promotionsPublicRouter } from '../../modules/promotions/index.js'
import { sitePublicRouter } from '../../modules/site/index.js'
import { testimonialsPublicRouter } from '../../modules/testimonials/index.js'
import { localesPublicRouter } from '../i18n/locales.routes.js'
import { publicLocale } from '../i18n/public-locale.js'
import { logger } from '../logger.js'
import { rateLimit } from '../middleware/rate-limit.js'
import type { RateLimiter } from '../rate-limit/rate-limiter.js'
import { hashIp } from '../security/hash.js'
import { publicCache } from './cache.js'
import { getClientIp } from './client-ip.js'

export const PUBLIC_RATE_LIMIT = { limit: 300, windowSeconds: 60 } as const

/**
 * Public read API: rate limited per hashed IP (300 per minute) and CDN-cacheable.
 * Mounted after /health, which stays unlimited and no-store.
 */
export function createPublicRouter(limiter: RateLimiter, inquiriesRouter: Router): Router {
  const router = Router()
  router.use(rateLimit({ limiter, key: (req) => `public:${hashIp(getClientIp(req))}`, logger }))
  router.use(publicCache)
  router.use(publicLocale)
  router.use(
    localesPublicRouter,
    sitePublicRouter,
    outletsPublicRouter,
    catalogPublicRouter,
    testimonialsPublicRouter,
    galleryPublicRouter,
    faqsPublicRouter,
    promotionsPublicRouter,
    inquiriesRouter,
  )
  return router
}
