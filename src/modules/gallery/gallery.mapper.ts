import { toMediaDto, type MediaDto } from '../media/index.js'
import type { GalleryRow } from './gallery.repository.js'

export interface GalleryItemDto {
  id: string
  caption: string | null
  image: MediaDto
}

export function toGalleryItemDto(row: GalleryRow): GalleryItemDto {
  return { id: row.id, caption: row.caption, image: toMediaDto(row.media) }
}
