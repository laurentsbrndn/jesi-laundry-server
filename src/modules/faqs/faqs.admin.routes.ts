import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import {
  type FaqsAdminController,
  validateCreate,
  validateId,
  validateList,
  validateReorder,
  validateTranslation,
  validateUpdate,
} from './faqs.admin.controller.js'

export function createFaqsAdminRouter(controller: FaqsAdminController): Router {
  const router = Router()
  const staff = requireRole('OWNER', 'EDITOR')

  router.get('/faqs', staff, validateList, controller.list)
  router.post('/faqs', staff, validateCreate, controller.create)
  // Declared before /faqs/:id so "reorder" is not read as an id.
  router.patch('/faqs/reorder', staff, validateReorder, controller.reorder)
  router.get('/faqs/:id', staff, validateId, controller.get)
  router.patch('/faqs/:id', staff, validateUpdate, controller.update)
  router.delete('/faqs/:id', staff, validateId, controller.remove)
  router.delete(
    '/faqs/:id/translations/:locale',
    staff,
    validateTranslation,
    controller.removeTranslation,
  )
  return router
}
