import { Router } from 'express'
import type { PromotionsController } from './promotions.controller.js'

export function createPromotionsPublicRouter(controller: PromotionsController): Router {
  const router = Router()
  router.get('/promotions', controller.list)
  return router
}
