import { Router } from 'express'
import { type OutletsController, validateOutletSlug } from './outlets.controller.js'

export function createOutletsPublicRouter(controller: OutletsController): Router {
  const router = Router()
  router.get('/outlets', controller.list)
  router.get('/outlets/:slug', validateOutletSlug, controller.getBySlug)
  return router
}
