import { Router } from 'express'
import type { FaqsController } from './faqs.controller.js'

export function createFaqsPublicRouter(controller: FaqsController): Router {
  const router = Router()
  router.get('/faqs', controller.list)
  return router
}
