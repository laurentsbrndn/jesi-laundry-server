import { prisma } from '../../core/db/prisma.js'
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
