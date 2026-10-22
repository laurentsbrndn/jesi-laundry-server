import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import {
  type TestimonialsAdminController,
  validateCreate,
  validateId,
  validateList,
  validateReorder,
  validateStatus,
  validateTranslation,
  validateUpdate,
} from './testimonials.admin.controller.js'

export function createTestimonialsAdminRouter(controller: TestimonialsAdminController): Router {
  const router = Router()
  const staff = requireRole('OWNER', 'EDITOR')

  router.get('/testimonials', staff, validateList, controller.list)
  router.post('/testimonials', staff, validateCreate, controller.create)
  // Declared before /testimonials/:id so "reorder" is not read as an id.
  router.patch('/testimonials/reorder', staff, validateReorder, controller.reorder)
  router.get('/testimonials/:id', staff, validateId, controller.get)
  router.patch('/testimonials/:id', staff, validateUpdate, controller.update)
  router.patch('/testimonials/:id/status', staff, validateStatus, controller.updateStatus)
  router.delete('/testimonials/:id', staff, validateId, controller.remove)
  router.delete(
    '/testimonials/:id/translations/:locale',
    staff,
    validateTranslation,
    controller.removeTranslation,
  )
  return router
}
