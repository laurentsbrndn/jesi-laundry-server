import { prisma } from '../../core/db/prisma.js'
import { businessProfileService } from '../business-profile/index.js'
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
