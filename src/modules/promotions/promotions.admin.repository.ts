import type { DbTransaction } from '../../core/db/transaction.js'
import { mediaSelect } from '../media/index.js'

type PromotionsDb = Pick<DbTransaction, 'promotion'>

export type PromotionState = 'running' | 'scheduled' | 'ended' | 'inactive'

const promotionSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  badgeText: true,
  terms: true,
  imageId: true,
  startsAt: true,
  endsAt: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  image: { select: mediaSelect },
} as const

export interface PromotionData {
  title: string
  slug: string
  description?: string | null
  badgeText?: string | null
  terms?: string | null
  imageId?: string | null
  startsAt: Date
  endsAt: Date
  isActive: boolean
  sortOrder: number
}

export type PromotionChanges = Partial<Omit<PromotionData, 'sortOrder'>>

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
            { title: { contains: filter.q, mode: 'insensitive' as const } },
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

    create(data: PromotionData, tx: PromotionsDb) {
      return tx.promotion.create({ data, select: promotionSelect })
    },

    update(id: string, data: PromotionChanges, tx: PromotionsDb) {
      return tx.promotion.update({ where: { id }, data, select: promotionSelect })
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
