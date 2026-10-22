import { translationFilter } from '../../core/i18n/pick.js'
import type { PrismaClient } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type TestimonialsClient = Pick<PrismaClient, 'testimonial'>

const testimonialSelect = (locale: string) =>
  ({
    id: true,
    customerName: true,
    rating: true,
    avatar: { select: mediaSelect },
    translations: {
      where: translationFilter(locale),
      select: { locale: true, customerLabel: true, content: true },
    },
    service: {
      select: {
        slug: true,
        isActive: true,
        translations: { where: translationFilter(locale), select: { locale: true, name: true } },
      },
    },
  }) as const

export interface TestimonialFilter {
  featured?: boolean
  skip: number
  take: number
  locale: string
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
          select: testimonialSelect(filter.locale),
        }),
        client.testimonial.count({ where }),
      ])
      return { items, total }
    },

    findFeaturedApproved(limit: number, locale: string) {
      return client.testimonial.findMany({
        where: { status: 'APPROVED', isFeatured: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        take: limit,
        select: testimonialSelect(locale),
      })
    },
  }
}

export type TestimonialsRepository = ReturnType<typeof createTestimonialsRepository>
export type TestimonialRow = Awaited<
  ReturnType<TestimonialsRepository['findFeaturedApproved']>
>[number]
