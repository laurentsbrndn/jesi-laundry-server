import { prisma } from '../../core/db/prisma.js'
import { createFaqsController } from './faqs.controller.js'
import { createFaqsPublicRouter } from './faqs.public.routes.js'
import { createFaqsRepository } from './faqs.repository.js'
import { createFaqsService } from './faqs.service.js'

export const faqsService = createFaqsService(createFaqsRepository(prisma))

export const faqsPublicRouter = createFaqsPublicRouter(createFaqsController(faqsService))

export type { FaqDto } from './faqs.mapper.js'
export type { FaqsService } from './faqs.service.js'
