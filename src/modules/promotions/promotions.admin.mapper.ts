import { toTranslationMap } from '../../core/i18n/pick.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { PromotionAdminRow, PromotionState } from './promotions.admin.repository.js'

export interface PromotionTextDto {
  title: string
  description: string | null
  badgeText: string | null
  terms: string | null
}

export interface PromotionAdminDto {
  id: string
  slug: string
  /** Every language that has a translation, keyed by language code. */
  translations: Record<string, PromotionTextDto>
  imageId: string | null
  image: MediaDto | null
  /** ISO 8601 UTC. */
  startsAt: string
  endsAt: string
  isActive: boolean
  /** What visitors get right now: running is the only state that is public. */
  state: PromotionState
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export function promotionState(
  row: Pick<PromotionAdminRow, 'isActive' | 'startsAt' | 'endsAt'>,
  now: Date,
): PromotionState {
  if (!row.isActive) return 'inactive'
  if (row.startsAt > now) return 'scheduled'
  if (row.endsAt < now) return 'ended'
  return 'running'
}

export function toPromotionAdminDto(row: PromotionAdminRow, now: Date): PromotionAdminDto {
  return {
    id: row.id,
    slug: row.slug,
    translations: toTranslationMap(row.translations, (text) => ({
      title: text.title,
      description: text.description,
      badgeText: text.badgeText,
      terms: text.terms,
    })),
    imageId: row.imageId,
    image: toNullableMediaDto(row.image),
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    isActive: row.isActive,
    state: promotionState(row, now),
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
