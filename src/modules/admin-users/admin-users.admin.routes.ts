import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import {
  type AdminUsersController,
  validateCreate,
  validateIdParam,
  validateList,
  validateResetPassword,
  validateUpdate,
} from './admin-users.controller.js'

export function createAdminUsersAdminRouter(controller: AdminUsersController): Router {
  const router = Router()
  // Scoped to this path so it never touches other admin modules mounted next to it.
  router.use('/admin-users', requireRole('OWNER'))
  router.get('/admin-users', validateList, controller.list)
  router.post('/admin-users', validateCreate, controller.create)
  router.get('/admin-users/:id', validateIdParam, controller.get)
  router.patch('/admin-users/:id', validateUpdate, controller.update)
  router.delete('/admin-users/:id', validateIdParam, controller.remove)
  router.post('/admin-users/:id/reset-password', validateResetPassword, controller.resetPassword)
  return router
}
