import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import {
  type InquiriesAdminController,
  validateId,
  validateList,
  validateUpdate,
} from './inquiries.admin.controller.js'

export function createInquiriesAdminRouter(controller: InquiriesAdminController): Router {
  const router = Router()
  // Roles are set per route: EDITOR handles inquiries, only OWNER can delete one for good.
  const staff = requireRole('OWNER', 'EDITOR')
  const owner = requireRole('OWNER')

  router.get('/inquiries', staff, validateList, controller.list)
  router.get('/inquiries/:id', staff, validateId, controller.get)
  router.patch('/inquiries/:id', staff, validateUpdate, controller.update)
  router.delete('/inquiries/:id', owner, validateId, controller.remove)
  return router
}
