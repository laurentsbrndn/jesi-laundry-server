import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { auditService } from '../audit/index.js'
import { assertMediaExists } from '../media/index.js'
import { createBusinessProfileAdminController } from './business-profile.admin.controller.js'
import { createBusinessProfileAdminRepository } from './business-profile.admin.repository.js'
import { createBusinessProfileAdminRouter } from './business-profile.admin.routes.js'
import { createBusinessProfileAdminService } from './business-profile.admin.service.js'
import { createBusinessProfileRepository } from './business-profile.repository.js'
import { createBusinessProfileService } from './business-profile.service.js'

export const businessProfileService = createBusinessProfileService(
  createBusinessProfileRepository(prisma),
)

export type { BusinessProfileDto } from './business-profile.mapper.js'
export type { BusinessProfileService, ContactDefaults } from './business-profile.service.js'

export const siteAdminRouter = createBusinessProfileAdminRouter(
  createBusinessProfileAdminController(
    createBusinessProfileAdminService({
      repository: createBusinessProfileAdminRepository(prisma),
      audit: auditService,
      transaction: runInTransaction,
      assertMediaExists,
    }),
    () => new Date(),
  ),
)
