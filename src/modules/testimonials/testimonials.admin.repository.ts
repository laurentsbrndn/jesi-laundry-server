import type { DbTransaction } from '../../core/db/transaction.js'
import { DEFAULT_LOCALE } from '../../core/i18n/locales.js'
import { definedFields } from '../../core/utils/object.js'
import { mediaSelect } from '../media/index.js'

type TestimonialsDb = Pick<DbTransaction, 'testimonial' | 'service' | 'testimonialTranslation'>

type Status = 'PENDING' | 'APPROVED' | 'REJECTED'

const testimonialSelect = {
  id: true,
  customerName: true,
  rating: true,
  translations: { select: { locale: true, customerLabel: true, content: true } },
  avatarId: true,
  serviceId: true,
  status: true,
  isFeatured: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  avatar: { select: mediaSelect },
  service: {
    select: {
      id: true,
      slug: true,
      isActive: true,
      translations: { where: { locale: DEFAULT_LOCALE }, select: { locale: true, name: true } },
    },
  },
} as const

export interface TestimonialText {
  customerLabel?: string | null | undefined
  content: string
}

export interface TestimonialData {
  customerName: string
  rating: number
  translations: Record<string, TestimonialText>
  avatarId?: string | null
  serviceId?: string | null
  status: Status
  isFeatured: boolean
  sortOrder: number
}

export type TestimonialChanges = Partial<
  Omit<TestimonialData, 'sortOrder' | 'status' | 'translations'>
>

const textData = (text: TestimonialText) => ({
  content: text.content,
  ...definedFields({ customerLabel: text.customerLabel }),
})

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
            {
              translations: {
                some: { content: { contains: filter.q, mode: 'insensitive' as const } },
              },
            },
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

    create({ translations, ...data }: TestimonialData, tx: TestimonialsDb) {
      return tx.testimonial.create({
        data: {
          ...data,
          translations: {
            create: Object.entries(translations).map(([locale, text]) => ({
              locale,
              ...textData(text),
            })),
          },
        },
        select: testimonialSelect,
      })
    },

    update(
      id: string,
      data: TestimonialChanges & { status?: Status },
      translations: Record<string, TestimonialText> | undefined,
      tx: TestimonialsDb,
    ) {
      return tx.testimonial.update({
        where: { id },
        data: {
          ...data,
          ...(translations !== undefined && {
            translations: {
              upsert: Object.entries(translations).map(([locale, text]) => ({
                where: { testimonialId_locale: { testimonialId: id, locale } },
                create: { locale, ...textData(text) },
                update: definedFields({
                  content: text.content,
                  customerLabel: text.customerLabel,
                }),
              })),
            },
          }),
        },
        select: testimonialSelect,
      })
    },

    async deleteTranslation(id: string, locale: string, tx: TestimonialsDb): Promise<number> {
      const result = await tx.testimonialTranslation.deleteMany({
        where: { testimonialId: id, locale },
      })
      return result.count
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
