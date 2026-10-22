import { Router } from 'express'
import { requireCronSecret } from '../../core/middleware/require-cron-secret.js'
import type { MaintenanceController } from './maintenance.controller.js'

/** Mounted at /api/v1/internal: not public, not admin, and never rate limited or cached. */
export function createMaintenanceInternalRouter(
  controller: MaintenanceController,
  cronSecret: string | undefined,
): Router {
  const router = Router()
  router.get('/cron/cleanup', requireCronSecret(cronSecret), controller.cleanup)
  return router
}
