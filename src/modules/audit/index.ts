import { prisma } from '../../core/db/prisma.js'
import { createAuditController } from './audit.controller.js'
import { createAuditAdminRouter } from './audit.admin.routes.js'
import { createAuditRepository } from './audit.repository.js'
import { createAuditService } from './audit.service.js'

export const auditService = createAuditService(createAuditRepository(prisma))

export const auditAdminRouter = createAuditAdminRouter(createAuditController(auditService))

export type { AuditAction, AuditMetadata, NewAuditLog } from './audit.repository.js'
export type { AuditService } from './audit.service.js'
