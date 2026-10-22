import { prisma } from '../../core/db/prisma.js'
import { runInTransaction } from '../../core/db/transaction.js'
import { auditService } from '../audit/index.js'
import { assertMediaExists } from '../media/index.js'
import { createTestimonialsAdminController } from './testimonials.admin.controller.js'
import { createTestimonialsAdminRepository } from './testimonials.admin.repository.js'
import { createTestimonialsAdminRouter } from './testimonials.admin.routes.js'
import { createTestimonialsAdminService } from './testimonials.admin.service.js'
import { createTestimonialsController } from './testimonials.controller.js'
import { createTestimonialsPublicRouter } from './testimonials.public.routes.js'
import { createTestimonialsRepository } from './testimonials.repository.js'
import { createTestimonialsService } from './testimonials.service.js'

export const testimonialsService = createTestimonialsService(createTestimonialsRepository(prisma))

export const testimonialsPublicRouter = createTestimonialsPublicRouter(
  createTestimonialsController(testimonialsService),
)

export type { TestimonialDto } from './testimonials.mapper.js'
export type { TestimonialsService } from './testimonials.service.js'

export const testimonialsAdminRouter = createTestimonialsAdminRouter(
  createTestimonialsAdminController(
    createTestimonialsAdminService({
      repository: createTestimonialsAdminRepository(prisma),
      audit: auditService,
      transaction: runInTransaction,
      assertMediaExists,
    }),
  ),
)
