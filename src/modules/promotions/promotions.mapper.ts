import { createTranslationPicker } from '../../core/i18n/pick.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { PromotionRow } from './promotions.repository.js'

export interface PromotionDto {
  title: string
  slug: string
  description: string | null
  badgeText: string | null
  terms: string | null
  /** ISO 8601 UTC. */
  startsAt: string
  endsAt: string
  image: MediaDto | null
  /** True when the text is in the default language because the requested one is missing. */
  fallback: boolean
}

export function toPromotionDto(row: PromotionRow, locale: string): PromotionDto {
  const picker = createTranslationPicker(locale)
  const text = picker.pick(row.translations)
  return {
    title: text.title,
    slug: row.slug,
    description: text.description,
    badgeText: text.badgeText,
    terms: text.terms,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    image: toNullableMediaDto(row.image),
    fallback: picker.fellBack,
  }
}
