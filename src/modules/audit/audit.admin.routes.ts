import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import { type AuditController, validateAuditLogsQuery } from './audit.controller.js'

export function createAuditAdminRouter(controller: AuditController): Router {
  const router = Router()
  router.get('/audit-logs', requireRole('OWNER'), validateAuditLogsQuery, controller.list)
  return router
}
