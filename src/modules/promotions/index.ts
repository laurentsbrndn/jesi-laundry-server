import { prisma } from '../../core/db/prisma.js'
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
