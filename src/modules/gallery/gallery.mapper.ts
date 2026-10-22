import { createTranslationPicker } from '../../core/i18n/pick.js'
import { toMediaDto, type MediaDto } from '../media/index.js'
import type { GalleryRow } from './gallery.repository.js'

export interface GalleryItemDto {
  id: string
  caption: string | null
  image: MediaDto
  /** True when the caption is in the default language because the requested one is missing. */
  fallback: boolean
}

export function toGalleryItemDto(row: GalleryRow, locale: string): GalleryItemDto {
  const picker = createTranslationPicker(locale)
  const text = picker.pick(row.translations)
  return {
    id: row.id,
    caption: text.caption,
    image: toMediaDto(row.media),
    fallback: picker.fellBack,
  }
}
