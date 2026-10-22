import type { DbTransaction } from '../../core/db/transaction.js'
import { mediaSelect } from '../media/index.js'

type TestimonialsDb = Pick<DbTransaction, 'testimonial' | 'service'>

type Status = 'PENDING' | 'APPROVED' | 'REJECTED'

const testimonialSelect = {
  id: true,
  customerName: true,
  customerLabel: true,
  rating: true,
  content: true,
  avatarId: true,
  serviceId: true,
  status: true,
  isFeatured: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  avatar: { select: mediaSelect },
  service: { select: { id: true, name: true, slug: true, isActive: true } },
} as const

export interface TestimonialData {
  customerName: string
  customerLabel?: string | null
  rating: number
  content: string
  avatarId?: string | null
  serviceId?: string | null
  status: Status
  isFeatured: boolean
  sortOrder: number
}

export type TestimonialChanges = Partial<Omit<TestimonialData, 'sortOrder' | 'status'>>

export function createTestimonialsAdminRepository(client: TestimonialsDb) {
  return {
    async findPage(filter: {
      q?: string
      status?: Status
      isFeatured?: boolean
      serviceId?: string
      skip: number
      take: number
    }) {
      const where = {
        ...(filter.status !== undefined && { status: filter.status }),
        ...(filter.isFeatured !== undefined && { isFeatured: filter.isFeatured }),
        ...(filter.serviceId !== undefined && { serviceId: filter.serviceId }),
        ...(filter.q !== undefined && {
          OR: [
            { customerName: { contains: filter.q, mode: 'insensitive' as const } },
            { content: { contains: filter.q, mode: 'insensitive' as const } },
          ],
        }),
      }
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

    find(id: string, tx?: TestimonialsDb) {
      return (tx ?? client).testimonial.findUnique({ where: { id }, select: testimonialSelect })
    },

    async serviceExists(id: string, tx: TestimonialsDb): Promise<boolean> {
      return (await tx.service.findUnique({ where: { id }, select: { id: true } })) !== null
    },

    async nextSortOrder(tx: TestimonialsDb): Promise<number> {
      const result = await tx.testimonial.aggregate({ _max: { sortOrder: true } })
      return (result._max.sortOrder ?? 0) + 1
    },

    create(data: TestimonialData, tx: TestimonialsDb) {
      return tx.testimonial.create({ data, select: testimonialSelect })
    },

    update(id: string, data: TestimonialChanges & { status?: Status }, tx: TestimonialsDb) {
      return tx.testimonial.update({ where: { id }, data, select: testimonialSelect })
    },

    async delete(id: string, tx: TestimonialsDb): Promise<void> {
      await tx.testimonial.delete({ where: { id }, select: { id: true } })
    },

    async findExistingIds(ids: readonly string[], tx: TestimonialsDb): Promise<string[]> {
      const rows = await tx.testimonial.findMany({
        where: { id: { in: [...ids] } },
        select: { id: true },
      })
      return rows.map((row) => row.id)
    },

    async setSortOrder(id: string, sortOrder: number, tx: TestimonialsDb): Promise<void> {
      await tx.testimonial.update({ where: { id }, data: { sortOrder }, select: { id: true } })
    },
  }
}

export type TestimonialsAdminRepository = ReturnType<typeof createTestimonialsAdminRepository>
export type TestimonialAdminRow = NonNullable<
  Awaited<ReturnType<TestimonialsAdminRepository['find']>>
>
