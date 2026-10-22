import type { DbTransaction } from '../../core/db/transaction.js'
import { definedFields } from '../../core/utils/object.js'
import { mediaSelect } from '../media/index.js'

type GalleryDb = Pick<DbTransaction, 'galleryItem' | 'galleryItemTranslation'>

const itemSelect = {
  id: true,
  mediaId: true,
  translations: { select: { locale: true, caption: true } },
  isPublished: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  media: { select: mediaSelect },
} as const

export interface GalleryText {
  caption?: string | null | undefined
}

export interface GalleryItemData {
  mediaId: string
  isPublished: boolean
  sortOrder: number
  translations: Record<string, GalleryText>
}

export type GalleryItemChanges = Partial<{ isPublished: boolean }>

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

    create({ translations, ...data }: GalleryItemData, tx: GalleryDb) {
      return tx.galleryItem.create({
        data: {
          ...data,
          translations: {
            create: Object.entries(translations).map(([locale, text]) => ({
              locale,
              ...definedFields({ caption: text.caption }),
            })),
          },
        },
        select: itemSelect,
      })
    },

    update(
      id: string,
      data: GalleryItemChanges,
      translations: Record<string, GalleryText> | undefined,
      tx: GalleryDb,
    ) {
      return tx.galleryItem.update({
        where: { id },
        data: {
          ...data,
          ...(translations !== undefined && {
            translations: {
              upsert: Object.entries(translations).map(([locale, text]) => ({
                where: { galleryItemId_locale: { galleryItemId: id, locale } },
                create: { locale, ...definedFields({ caption: text.caption }) },
                update: definedFields({ caption: text.caption }),
              })),
            },
          }),
        },
        select: itemSelect,
      })
    },

    async deleteTranslation(id: string, locale: string, tx: GalleryDb): Promise<number> {
      const result = await tx.galleryItemTranslation.deleteMany({
        where: { galleryItemId: id, locale },
      })
      return result.count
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
