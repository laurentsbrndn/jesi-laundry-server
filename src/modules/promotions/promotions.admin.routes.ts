import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import {
  type PromotionsAdminController,
  validateCreate,
  validateId,
  validateList,
  validateReorder,
  validateTranslation,
  validateUpdate,
} from './promotions.admin.controller.js'

export function createPromotionsAdminRouter(controller: PromotionsAdminController): Router {
  const router = Router()
  const staff = requireRole('OWNER', 'EDITOR')

  router.get('/promotions', staff, validateList, controller.list)
  router.post('/promotions', staff, validateCreate, controller.create)
  // Declared before /promotions/:id so "reorder" is not read as an id.
  router.patch('/promotions/reorder', staff, validateReorder, controller.reorder)
  router.get('/promotions/:id', staff, validateId, controller.get)
  router.patch('/promotions/:id', staff, validateUpdate, controller.update)
  router.delete('/promotions/:id', staff, validateId, controller.remove)
  router.delete(
    '/promotions/:id/translations/:locale',
    staff,
    validateTranslation,
    controller.removeTranslation,
  )
  return router
}
