import { toTestimonialDto, type TestimonialDto } from './testimonials.mapper.js'
import type { TestimonialsRepository } from './testimonials.repository.js'

export function createTestimonialsService(repository: TestimonialsRepository) {
  return {
    async list(query: {
      featured?: boolean | undefined
      page: number
      pageSize: number
    }): Promise<{ items: TestimonialDto[]; total: number }> {
      const { items, total } = await repository.findApproved({
        ...(query.featured !== undefined && { featured: query.featured }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toTestimonialDto), total }
    },

    async listFeatured(limit: number): Promise<TestimonialDto[]> {
      const rows = await repository.findFeaturedApproved(limit)
      return rows.map(toTestimonialDto)
    },
  }
}

export type TestimonialsService = ReturnType<typeof createTestimonialsService>
