import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { auditService } from '../audit/index.js'
import { assertMediaExists } from '../media/index.js'
import { businessProfileService } from '../business-profile/index.js'
import { createOutletsAdminController } from './outlets.admin.controller.js'
import { createOutletsAdminRepository } from './outlets.admin.repository.js'
import { createOutletsAdminRouter } from './outlets.admin.routes.js'
import { createOutletsAdminService } from './outlets.admin.service.js'
import { createOutletsController } from './outlets.controller.js'
import { createOutletsPublicRouter } from './outlets.public.routes.js'
import { createOutletsRepository } from './outlets.repository.js'
import { createOutletsService } from './outlets.service.js'

export const outletsService = createOutletsService({
  repository: createOutletsRepository(prisma),
  businessProfile: businessProfileService,
})

export const outletsPublicRouter = createOutletsPublicRouter(
  createOutletsController(outletsService),
)

export type { OutletDto } from './outlets.mapper.js'
export type { OutletsService } from './outlets.service.js'

export const outletsAdminRouter = createOutletsAdminRouter(
  createOutletsAdminController(
    createOutletsAdminService({
      repository: createOutletsAdminRepository(prisma),
      audit: auditService,
      transaction: runInTransaction,
      assertMediaExists,
    }),
  ),
)
