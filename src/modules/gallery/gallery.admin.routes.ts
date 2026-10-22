import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import {
  type GalleryAdminController,
  validateCreate,
  validateId,
  validateList,
  validateReorder,
  validateTranslation,
  validateUpdate,
} from './gallery.admin.controller.js'

export function createGalleryAdminRouter(controller: GalleryAdminController): Router {
  const router = Router()
  const staff = requireRole('OWNER', 'EDITOR')

  router.get('/gallery', staff, validateList, controller.list)
  router.post('/gallery', staff, validateCreate, controller.create)
  // Declared before /gallery/:id so "reorder" is not read as an id.
  router.patch('/gallery/reorder', staff, validateReorder, controller.reorder)
  router.get('/gallery/:id', staff, validateId, controller.get)
  router.patch('/gallery/:id', staff, validateUpdate, controller.update)
  router.delete('/gallery/:id', staff, validateId, controller.remove)
  router.delete(
    '/gallery/:id/translations/:locale',
    staff,
    validateTranslation,
    controller.removeTranslation,
  )
  return router
}
