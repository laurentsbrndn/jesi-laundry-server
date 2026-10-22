import { env } from '../../config/env.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { logger } from '../../core/logger.js'
import { auditService } from '../audit/index.js'
import { createMaintenanceController } from './maintenance.controller.js'
import { createMaintenanceInternalRouter } from './maintenance.internal.routes.js'
import { createMaintenanceRepository } from './maintenance.repository.js'
import { createMaintenanceService } from './maintenance.service.js'

export const maintenanceService = createMaintenanceService({
  repository: createMaintenanceRepository(),
  audit: auditService,
  transaction: runInTransaction,
  retention: {
    spamDays: env.INQUIRY_RETENTION_SPAM_DAYS,
    closedDays: env.INQUIRY_RETENTION_CLOSED_DAYS,
  },
  logger,
})

export const maintenanceInternalRouter = createMaintenanceInternalRouter(
  createMaintenanceController(maintenanceService),
  env.CRON_SECRET,
)

export type { CleanupResult, MaintenanceService } from './maintenance.service.js'
