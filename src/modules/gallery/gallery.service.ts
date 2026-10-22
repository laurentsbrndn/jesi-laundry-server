import { toGalleryItemDto, type GalleryItemDto } from './gallery.mapper.js'
import type { GalleryRepository } from './gallery.repository.js'

export function createGalleryService(repository: GalleryRepository) {
  return {
    async list(
      query: { page: number; pageSize: number },
      locale: string,
    ): Promise<{ items: GalleryItemDto[]; total: number }> {
      const { items, total } = await repository.findPublished(
        (query.page - 1) * query.pageSize,
        query.pageSize,
        locale,
      )
      return { items: items.map((row) => toGalleryItemDto(row, locale)), total }
    },
  }
}

export type GalleryService = ReturnType<typeof createGalleryService>
