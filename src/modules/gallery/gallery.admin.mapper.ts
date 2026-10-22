import { toTranslationMap } from '../../core/i18n/pick.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { GalleryItemAdminRow } from './gallery.admin.repository.js'

export interface GalleryTextDto {
  caption: string | null
}

export interface GalleryItemAdminDto {
  id: string
  mediaId: string
  media: MediaDto | null
  /** Every language that has a caption row, keyed by language code. */
  translations: Record<string, GalleryTextDto>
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
    translations: toTranslationMap(row.translations, (text) => ({ caption: text.caption })),
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
