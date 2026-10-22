import type { DbTransaction } from '../../core/db/transaction.js'
import { definedFields } from '../../core/utils/object.js'
import { mediaSelect } from '../media/index.js'

type PromotionsDb = Pick<DbTransaction, 'promotion' | 'promotionTranslation'>

export type PromotionState = 'running' | 'scheduled' | 'ended' | 'inactive'

const promotionSelect = {
  id: true,
  slug: true,
  translations: {
    select: { locale: true, title: true, description: true, badgeText: true, terms: true },
  },
  imageId: true,
  startsAt: true,
  endsAt: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  image: { select: mediaSelect },
} as const

export interface PromotionText {
  title: string
  description?: string | null | undefined
  badgeText?: string | null | undefined
  terms?: string | null | undefined
}

export interface PromotionData {
  slug: string
  imageId?: string | null
  startsAt: Date
  endsAt: Date
  isActive: boolean
  sortOrder: number
  translations: Record<string, PromotionText>
}

export type PromotionChanges = Partial<Omit<PromotionData, 'sortOrder' | 'translations'>>

const textData = (text: PromotionText) => ({
  title: text.title,
  ...definedFields({
    description: text.description,
    badgeText: text.badgeText,
    terms: text.terms,
  }),
})

/** The same windows the public API uses, so the admin `state` filter and the public list agree. */
function stateWhere(state: PromotionState, now: Date) {
  switch (state) {
    case 'inactive':
      return { isActive: false }
    case 'scheduled':
      return { isActive: true, startsAt: { gt: now } }
    case 'ended':
      return { isActive: true, endsAt: { lt: now } }
    case 'running':
      return { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } }
  }
}

export function createPromotionsAdminRepository(client: PromotionsDb) {
  return {
    async findPage(filter: {
      q?: string
      isActive?: boolean
      state?: PromotionState
      now: Date
      skip: number
      take: number
    }) {
      const where = {
        ...(filter.isActive !== undefined && { isActive: filter.isActive }),
        ...(filter.state !== undefined && stateWhere(filter.state, filter.now)),
        ...(filter.q !== undefined && {
          OR: [
            {
              translations: {
                some: { title: { contains: filter.q, mode: 'insensitive' as const } },
              },
            },
            { slug: { contains: filter.q, mode: 'insensitive' as const } },
          ],
        }),
      }
      const [items, total] = await Promise.all([
        client.promotion.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { startsAt: 'desc' }],
          skip: filter.skip,
          take: filter.take,
          select: promotionSelect,
        }),
        client.promotion.count({ where }),
      ])
      return { items, total }
    },

    find(id: string, tx?: PromotionsDb) {
      return (tx ?? client).promotion.findUnique({ where: { id }, select: promotionSelect })
    },

    async slugTaken(slug: string, exceptId: string | undefined, tx: PromotionsDb) {
      const row = await tx.promotion.findFirst({
        where: { slug, ...(exceptId !== undefined && { id: { not: exceptId } }) },
        select: { id: true },
      })
      return row !== null
    },

    async nextSortOrder(tx: PromotionsDb): Promise<number> {
      const result = await tx.promotion.aggregate({ _max: { sortOrder: true } })
      return (result._max.sortOrder ?? 0) + 1
    },

    create({ translations, ...data }: PromotionData, tx: PromotionsDb) {
      return tx.promotion.create({
        data: {
          ...data,
          translations: {
            create: Object.entries(translations).map(([locale, text]) => ({
              locale,
              ...textData(text),
            })),
          },
        },
        select: promotionSelect,
      })
    },

    update(
      id: string,
      data: PromotionChanges,
      translations: Record<string, PromotionText> | undefined,
      tx: PromotionsDb,
    ) {
      return tx.promotion.update({
        where: { id },
        data: {
          ...data,
          ...(translations !== undefined && {
            translations: {
              upsert: Object.entries(translations).map(([locale, text]) => ({
                where: { promotionId_locale: { promotionId: id, locale } },
                create: { locale, ...textData(text) },
                update: definedFields({
                  title: text.title,
                  description: text.description,
                  badgeText: text.badgeText,
                  terms: text.terms,
                }),
              })),
            },
          }),
        },
        select: promotionSelect,
      })
    },

    async deleteTranslation(id: string, locale: string, tx: PromotionsDb): Promise<number> {
      const result = await tx.promotionTranslation.deleteMany({
        where: { promotionId: id, locale },
      })
      return result.count
    },

    async delete(id: string, tx: PromotionsDb): Promise<void> {
      await tx.promotion.delete({ where: { id }, select: { id: true } })
    },

    async findExistingIds(ids: readonly string[], tx: PromotionsDb): Promise<string[]> {
      const rows = await tx.promotion.findMany({
        where: { id: { in: [...ids] } },
        select: { id: true },
      })
      return rows.map((row) => row.id)
    },

    async setSortOrder(id: string, sortOrder: number, tx: PromotionsDb): Promise<void> {
      await tx.promotion.update({ where: { id }, data: { sortOrder }, select: { id: true } })
    },
  }
}

export type PromotionsAdminRepository = ReturnType<typeof createPromotionsAdminRepository>
export type PromotionAdminRow = NonNullable<Awaited<ReturnType<PromotionsAdminRepository['find']>>>
