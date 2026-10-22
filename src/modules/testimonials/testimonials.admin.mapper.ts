import { defaultTranslation, toTranslationMap } from '../../core/i18n/pick.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { TestimonialAdminRow } from './testimonials.admin.repository.js'

export interface TestimonialTextDto {
  customerLabel: string | null
  content: string
}

export interface TestimonialAdminDto {
  id: string
  customerName: string
  rating: number
  /** Every language that has a translation, keyed by language code. */
  translations: Record<string, TestimonialTextDto>
  avatarId: string | null
  avatar: MediaDto | null
  serviceId: string | null
  /** `name` is in the default language. */
  service: { id: string; name: string; slug: string; isActive: boolean } | null
  status: string
  isFeatured: boolean
  sortOrder: number
  /** ISO 8601 UTC. */
  createdAt: string
  updatedAt: string
}

export function toTestimonialAdminDto(row: TestimonialAdminRow): TestimonialAdminDto {
  return {
    id: row.id,
    customerName: row.customerName,
    rating: row.rating,
    translations: toTranslationMap(row.translations, (text) => ({
      customerLabel: text.customerLabel,
      content: text.content,
    })),
    avatarId: row.avatarId,
    avatar: toNullableMediaDto(row.avatar),
    serviceId: row.serviceId,
    service:
      row.service === null
        ? null
        : {
            id: row.service.id,
            name: defaultTranslation(row.service.translations)?.name ?? '',
            slug: row.service.slug,
            isActive: row.service.isActive,
          },
    status: row.status,
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
