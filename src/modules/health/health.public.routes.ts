import { Router } from 'express'
import type { HealthController } from './health.controller.js'

/** Health stays no-store (the global default), never CDN-cached. */
export function createHealthPublicRouter(controller: HealthController): Router {
  const router = Router()
  router.get('/health', controller.getHealth)
  return router
}
