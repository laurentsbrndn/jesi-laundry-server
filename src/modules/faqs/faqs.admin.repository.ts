import type { DbTransaction } from '../../core/db/transaction.js'

type FaqsDb = Pick<DbTransaction, 'faq'>

const faqSelect = {
  id: true,
  question: true,
  answer: true,
  isPublished: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const

export interface FaqData {
  question: string
  answer: string
  isPublished: boolean
  sortOrder: number
}

export type FaqChanges = Partial<Omit<FaqData, 'sortOrder'>>

export function createFaqsAdminRepository(client: FaqsDb) {
  return {
    async findPage(filter: { q?: string; isPublished?: boolean; skip: number; take: number }) {
      const where = {
        ...(filter.isPublished !== undefined && { isPublished: filter.isPublished }),
        ...(filter.q !== undefined && {
          OR: [
            { question: { contains: filter.q, mode: 'insensitive' as const } },
            { answer: { contains: filter.q, mode: 'insensitive' as const } },
          ],
        }),
      }
      const [items, total] = await Promise.all([
        client.faq.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          skip: filter.skip,
          take: filter.take,
          select: faqSelect,
        }),
        client.faq.count({ where }),
      ])
      return { items, total }
    },

    find(id: string, tx?: FaqsDb) {
      return (tx ?? client).faq.findUnique({ where: { id }, select: faqSelect })
    },

    async nextSortOrder(tx: FaqsDb): Promise<number> {
      const result = await tx.faq.aggregate({ _max: { sortOrder: true } })
      return (result._max.sortOrder ?? 0) + 1
    },

    create(data: FaqData, tx: FaqsDb) {
      return tx.faq.create({ data, select: faqSelect })
    },

    update(id: string, data: FaqChanges, tx: FaqsDb) {
      return tx.faq.update({ where: { id }, data, select: faqSelect })
    },

    async delete(id: string, tx: FaqsDb): Promise<void> {
      await tx.faq.delete({ where: { id }, select: { id: true } })
    },

    async findExistingIds(ids: readonly string[], tx: FaqsDb): Promise<string[]> {
      const rows = await tx.faq.findMany({ where: { id: { in: [...ids] } }, select: { id: true } })
      return rows.map((row) => row.id)
    },

    async setSortOrder(id: string, sortOrder: number, tx: FaqsDb): Promise<void> {
      await tx.faq.update({ where: { id }, data: { sortOrder }, select: { id: true } })
    },
  }
}

export type FaqsAdminRepository = ReturnType<typeof createFaqsAdminRepository>
export type FaqAdminRow = NonNullable<Awaited<ReturnType<FaqsAdminRepository['find']>>>
