import { Router } from 'express'
import { env } from '../../config/env.js'
import { adminUsersAdminRouter } from '../../modules/admin-users/index.js'
import { auditAdminRouter } from '../../modules/audit/index.js'
import { siteAdminRouter } from '../../modules/business-profile/index.js'
import { catalogAdminRouter } from '../../modules/catalog/index.js'
import { faqsAdminRouter } from '../../modules/faqs/index.js'
import { galleryAdminRouter } from '../../modules/gallery/index.js'
import { inquiriesAdminRouter } from '../../modules/inquiries/index.js'
import { promotionsAdminRouter } from '../../modules/promotions/index.js'
import { testimonialsAdminRouter } from '../../modules/testimonials/index.js'
import { outletsAdminRouter } from '../../modules/outlets/index.js'
import type { AuthModule } from '../../modules/auth/index.js'
import { createMediaAdminRouter } from '../../modules/media/index.js'
import { notFound } from '../middleware/not-found.js'
import { createOriginCheck } from '../middleware/origin-check.js'

/**
 * Everything under /api/v1/admin. Order matters:
 *  1. CSRF Origin check for state-changing requests (also protects login),
 *  2. login and logout, which need no session,
 *  3. requireAuth, then every protected route (phase 6 mounts its admin modules here),
 *  4. a 404 so unknown admin paths never fall through to the cacheable public router.
 */
export function createAdminRouter(auth: AuthModule, mediaRouter?: Router): Router {
  const router = Router()
  router.use(createOriginCheck(env.CORS_ORIGINS))
  router.use('/auth', auth.publicRouter)
  router.use(auth.requireAuth)
  router.use('/auth', auth.protectedRouter)
  router.use(
    adminUsersAdminRouter,
    auditAdminRouter,
    mediaRouter ?? createMediaAdminRouter(),
    siteAdminRouter,
    outletsAdminRouter,
    catalogAdminRouter,
    testimonialsAdminRouter,
    galleryAdminRouter,
    faqsAdminRouter,
    promotionsAdminRouter,
    inquiriesAdminRouter,
  )
  router.use(notFound)
  return router
}
