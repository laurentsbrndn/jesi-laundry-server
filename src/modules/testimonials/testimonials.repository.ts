import type { PrismaClient } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type TestimonialsClient = Pick<PrismaClient, 'testimonial'>

const testimonialSelect = {
  id: true,
  customerName: true,
  customerLabel: true,
  rating: true,
  content: true,
  avatar: { select: mediaSelect },
  service: { select: { name: true, slug: true, isActive: true } },
} as const

export interface TestimonialFilter {
  featured?: boolean
  skip: number
  take: number
}

export function createTestimonialsRepository(client: TestimonialsClient) {
  return {
    async findApproved(filter: TestimonialFilter) {
      const where = {
        status: 'APPROVED',
        ...(filter.featured !== undefined && { isFeatured: filter.featured }),
      } as const
      const [items, total] = await Promise.all([
        client.testimonial.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
          skip: filter.skip,
          take: filter.take,
          select: testimonialSelect,
        }),
        client.testimonial.count({ where }),
      ])
      return { items, total }
    },

    findFeaturedApproved(limit: number) {
      return client.testimonial.findMany({
        where: { status: 'APPROVED', isFeatured: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        take: limit,
        select: testimonialSelect,
      })
    },
  }
}

export type TestimonialsRepository = ReturnType<typeof createTestimonialsRepository>
export type TestimonialRow = Awaited<
  ReturnType<TestimonialsRepository['findFeaturedApproved']>
>[number]
