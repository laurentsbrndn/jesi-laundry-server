import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { auditService } from '../audit/index.js'
import { createFaqsAdminController } from './faqs.admin.controller.js'
import { createFaqsAdminRepository } from './faqs.admin.repository.js'
import { createFaqsAdminRouter } from './faqs.admin.routes.js'
import { createFaqsAdminService } from './faqs.admin.service.js'
import { createFaqsController } from './faqs.controller.js'
import { createFaqsPublicRouter } from './faqs.public.routes.js'
import { createFaqsRepository } from './faqs.repository.js'
import { createFaqsService } from './faqs.service.js'

export const faqsService = createFaqsService(createFaqsRepository(prisma))

export const faqsPublicRouter = createFaqsPublicRouter(createFaqsController(faqsService))

export type { FaqDto } from './faqs.mapper.js'
export type { FaqsService } from './faqs.service.js'

export const faqsAdminRouter = createFaqsAdminRouter(
  createFaqsAdminController(
    createFaqsAdminService({
      repository: createFaqsAdminRepository(prisma),
      audit: auditService,
      transaction: runInTransaction,
    }),
  ),
)
