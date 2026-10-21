import { Router } from 'express'
import type { SiteController } from './site.controller.js'

export function createSitePublicRouter(controller: SiteController): Router {
  const router = Router()
  router.get('/site', controller.getSite)
  router.get('/site/structured-data', controller.getStructuredData)
  return router
}
