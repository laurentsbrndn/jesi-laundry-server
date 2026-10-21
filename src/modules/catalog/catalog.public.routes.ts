import { Router } from 'express'
import {
  type CatalogController,
  validateServiceSlug,
  validateServicesQuery,
} from './catalog.controller.js'

export function createCatalogPublicRouter(controller: CatalogController): Router {
  const router = Router()
  router.get('/service-categories', controller.listCategories)
  router.get('/services', validateServicesQuery, controller.listServices)
  router.get('/services/:slug', validateServiceSlug, controller.getService)
  return router
}
