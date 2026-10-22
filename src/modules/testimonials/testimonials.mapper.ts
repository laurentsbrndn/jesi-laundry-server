import { createTranslationPicker } from '../../core/i18n/pick.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { TestimonialRow } from './testimonials.repository.js'

export interface TestimonialDto {
  id: string
  customerName: string
  customerLabel: string | null
  rating: number
  content: string
  avatar: MediaDto | null
  /** The reviewed service, only while that service is still public. */
  service: { name: string; slug: string } | null
  /** True when any text is in the default language because the requested one is missing. */
  fallback: boolean
}

export function toTestimonialDto(row: TestimonialRow, locale: string): TestimonialDto {
  const picker = createTranslationPicker(locale)
  const text = picker.pick(row.translations)
  const service =
    row.service !== null && row.service.isActive
      ? { name: picker.pick(row.service.translations).name, slug: row.service.slug }
      : null
  return {
    id: row.id,
    customerName: row.customerName,
    customerLabel: text.customerLabel,
    rating: row.rating,
    content: text.content,
    avatar: toNullableMediaDto(row.avatar),
    service,
    fallback: picker.fellBack,
  }
}
