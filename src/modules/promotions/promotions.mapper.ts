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
}

export function toPromotionDto(row: PromotionRow): PromotionDto {
  return {
    title: row.title,
    slug: row.slug,
    description: row.description,
    badgeText: row.badgeText,
    terms: row.terms,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    image: toNullableMediaDto(row.image),
  }
}
