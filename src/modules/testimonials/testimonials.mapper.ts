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
}

export function toTestimonialDto(row: TestimonialRow): TestimonialDto {
  return {
    id: row.id,
    customerName: row.customerName,
    customerLabel: row.customerLabel,
    rating: row.rating,
    content: row.content,
    avatar: toNullableMediaDto(row.avatar),
    service:
      row.service !== null && row.service.isActive
        ? { name: row.service.name, slug: row.service.slug }
        : null,
  }
}
