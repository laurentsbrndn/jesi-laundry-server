import { toTestimonialDto, type TestimonialDto } from './testimonials.mapper.js'
import type { TestimonialsRepository } from './testimonials.repository.js'

export function createTestimonialsService(repository: TestimonialsRepository) {
  return {
    async list(
      query: {
        featured?: boolean | undefined
        page: number
        pageSize: number
      },
      locale: string,
    ): Promise<{ items: TestimonialDto[]; total: number }> {
      const { items, total } = await repository.findApproved({
        ...(query.featured !== undefined && { featured: query.featured }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        locale,
      })
      return { items: items.map((row) => toTestimonialDto(row, locale)), total }
    },

    async listFeatured(limit: number, locale: string): Promise<TestimonialDto[]> {
      const rows = await repository.findFeaturedApproved(limit, locale)
      return rows.map((row) => toTestimonialDto(row, locale))
    },
  }
}

export type TestimonialsService = ReturnType<typeof createTestimonialsService>
