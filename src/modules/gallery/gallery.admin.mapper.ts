import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { GalleryItemAdminRow } from './gallery.admin.repository.js'

export interface GalleryItemAdminDto {
  id: string
  mediaId: string
  media: MediaDto | null
  caption: string | null
  isPublished: boolean
  sortOrder: number
  /** ISO 8601 UTC. */
  createdAt: string
  updatedAt: string
}

export function toGalleryItemAdminDto(row: GalleryItemAdminRow): GalleryItemAdminDto {
  return {
    id: row.id,
    mediaId: row.mediaId,
    media: toNullableMediaDto(row.media),
    caption: row.caption,
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
