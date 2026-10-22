import type { DbTransaction } from '../../core/db/transaction.js'
import { mediaSelect } from '../media/index.js'

type GalleryDb = Pick<DbTransaction, 'galleryItem'>

const itemSelect = {
  id: true,
  mediaId: true,
  caption: true,
  isPublished: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  media: { select: mediaSelect },
} as const

export interface GalleryItemData {
  mediaId: string
  caption?: string | null
  isPublished: boolean
  sortOrder: number
}

export type GalleryItemChanges = Partial<Pick<GalleryItemData, 'caption' | 'isPublished'>>

export function createGalleryAdminRepository(client: GalleryDb) {
  return {
    async findPage(filter: { isPublished?: boolean; skip: number; take: number }) {
      const where = {
        ...(filter.isPublished !== undefined && { isPublished: filter.isPublished }),
      }
      const [items, total] = await Promise.all([
        client.galleryItem.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
          skip: filter.skip,
          take: filter.take,
          select: itemSelect,
        }),
        client.galleryItem.count({ where }),
      ])
      return { items, total }
    },

    find(id: string, tx?: GalleryDb) {
      return (tx ?? client).galleryItem.findUnique({ where: { id }, select: itemSelect })
    },

    async mediaInGallery(mediaId: string, tx: GalleryDb): Promise<boolean> {
      const row = await tx.galleryItem.findFirst({ where: { mediaId }, select: { id: true } })
      return row !== null
    },

    async nextSortOrder(tx: GalleryDb): Promise<number> {
      const result = await tx.galleryItem.aggregate({ _max: { sortOrder: true } })
      return (result._max.sortOrder ?? 0) + 1
    },

    create(data: GalleryItemData, tx: GalleryDb) {
      return tx.galleryItem.create({ data, select: itemSelect })
    },

    update(id: string, data: GalleryItemChanges, tx: GalleryDb) {
      return tx.galleryItem.update({ where: { id }, data, select: itemSelect })
    },

    async delete(id: string, tx: GalleryDb): Promise<void> {
      await tx.galleryItem.delete({ where: { id }, select: { id: true } })
    },

    async findExistingIds(ids: readonly string[], tx: GalleryDb): Promise<string[]> {
      const rows = await tx.galleryItem.findMany({
        where: { id: { in: [...ids] } },
        select: { id: true },
      })
      return rows.map((row) => row.id)
    },

    async setSortOrder(id: string, sortOrder: number, tx: GalleryDb): Promise<void> {
      await tx.galleryItem.update({ where: { id }, data: { sortOrder }, select: { id: true } })
    },
  }
}

export type GalleryAdminRepository = ReturnType<typeof createGalleryAdminRepository>
export type GalleryItemAdminRow = NonNullable<Awaited<ReturnType<GalleryAdminRepository['find']>>>
