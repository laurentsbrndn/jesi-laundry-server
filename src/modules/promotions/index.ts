import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { auditService } from '../audit/index.js'
import { assertMediaExists } from '../media/index.js'
import { createPromotionsAdminController } from './promotions.admin.controller.js'
import { createPromotionsAdminRepository } from './promotions.admin.repository.js'
import { createPromotionsAdminRouter } from './promotions.admin.routes.js'
import { createPromotionsAdminService } from './promotions.admin.service.js'
import { createPromotionsController } from './promotions.controller.js'
import { createPromotionsPublicRouter } from './promotions.public.routes.js'
import { createPromotionsRepository } from './promotions.repository.js'
import { createPromotionsService } from './promotions.service.js'

export const promotionsService = createPromotionsService({
  repository: createPromotionsRepository(prisma),
})

export const promotionsPublicRouter = createPromotionsPublicRouter(
  createPromotionsController(promotionsService),
)

export type { PromotionDto } from './promotions.mapper.js'
export type { PromotionsService } from './promotions.service.js'

export const promotionsAdminRouter = createPromotionsAdminRouter(
  createPromotionsAdminController(
    createPromotionsAdminService({
      repository: createPromotionsAdminRepository(prisma),
      audit: auditService,
      transaction: runInTransaction,
      assertMediaExists,
    }),
  ),
)
