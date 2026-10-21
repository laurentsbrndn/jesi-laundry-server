import type { PrismaClient } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type GalleryClient = Pick<PrismaClient, 'galleryItem'>

export function createGalleryRepository(client: GalleryClient) {
  return {
    async findPublished(skip: number, take: number) {
      const where = { isPublished: true } as const
      const [items, total] = await Promise.all([
        client.galleryItem.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
          skip,
          take,
          select: { id: true, caption: true, media: { select: mediaSelect } },
        }),
        client.galleryItem.count({ where }),
      ])
      return { items, total }
    },
  }
}

export type GalleryRepository = ReturnType<typeof createGalleryRepository>
export type GalleryRow = Awaited<ReturnType<GalleryRepository['findPublished']>>['items'][number]
