import { Router } from 'express'
import {
  type TestimonialsController,
  validateTestimonialsQuery,
} from './testimonials.controller.js'

export function createTestimonialsPublicRouter(controller: TestimonialsController): Router {
  const router = Router()
  router.get('/testimonials', validateTestimonialsQuery, controller.list)
  return router
}
