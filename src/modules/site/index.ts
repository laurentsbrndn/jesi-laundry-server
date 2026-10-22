import { env } from '../../config/env.js'
import { businessProfileService } from '../business-profile/index.js'
import { catalogService } from '../catalog/index.js'
import { faqsService } from '../faqs/index.js'
import { outletsService } from '../outlets/index.js'
import { promotionsService } from '../promotions/index.js'
import { testimonialsService } from '../testimonials/index.js'
import { createSiteController } from './site.controller.js'
import { createSitePublicRouter } from './site.public.routes.js'
import { createSiteService } from './site.service.js'

const siteService = createSiteService({
  businessProfile: businessProfileService,
  outlets: outletsService,
  catalog: catalogService,
  testimonials: testimonialsService,
  promotions: promotionsService,
  faqs: faqsService,
  siteUrl: env.SITE_URL ?? env.CORS_ORIGINS[0] ?? '',
})

export const sitePublicRouter = createSitePublicRouter(createSiteController(siteService))

export type { SiteBundleDto } from './site.service.js'
