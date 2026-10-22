import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import type { BusinessProfileAdminController } from './business-profile.admin.controller.js'

export function createBusinessProfileAdminRouter(
  controller: BusinessProfileAdminController,
): Router {
  const router = Router()
  router.get('/site', requireRole('OWNER'), controller.get)
  router.patch('/site', requireRole('OWNER'), controller.validateUpdate, controller.update)
  router.delete(
    '/site/translations/:locale',
    requireRole('OWNER'),
    controller.validateTranslation,
    controller.removeTranslation,
  )
  return router
}
