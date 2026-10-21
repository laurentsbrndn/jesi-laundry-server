import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import {
  type MediaController,
  validateId,
  validateList,
  validateUpdate,
} from './media.controller.js'

export function createMediaAdminRouter(controller: MediaController): Router {
  const router = Router()
  // Scoped to this path so it never touches other admin modules mounted next to it.
  router.use('/media', requireRole('OWNER', 'EDITOR'))
  router.get('/media', validateList, controller.list)
  router.post('/media/sign', controller.sign)
  router.post('/media', controller.validateRegister, controller.register)
  router.patch('/media/:id', validateUpdate, controller.updateAltText)
  router.delete('/media/:id', validateId, controller.remove)
  return router
}
