import { translationFilter } from '../../core/i18n/pick.js'
import type { PrismaClient } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type GalleryClient = Pick<PrismaClient, 'galleryItem'>

export function createGalleryRepository(client: GalleryClient) {
  return {
    async findPublished(skip: number, take: number, locale: string) {
      const where = { isPublished: true } as const
      const [items, total] = await Promise.all([
        client.galleryItem.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
          skip,
          take,
          select: {
            id: true,
            media: { select: mediaSelect },
            translations: {
              where: translationFilter(locale),
              select: { locale: true, caption: true },
            },
          },
        }),
        client.galleryItem.count({ where }),
      ])
      return { items, total }
    },
  }
}

export type GalleryRepository = ReturnType<typeof createGalleryRepository>
export type GalleryRow = Awaited<ReturnType<GalleryRepository['findPublished']>>['items'][number]
