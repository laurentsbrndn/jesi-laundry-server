import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { TestimonialAdminRow } from './testimonials.admin.repository.js'

export interface TestimonialAdminDto {
  id: string
  customerName: string
  customerLabel: string | null
  rating: number
  content: string
  avatarId: string | null
  avatar: MediaDto | null
  serviceId: string | null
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
    customerLabel: row.customerLabel,
    rating: row.rating,
    content: row.content,
    avatarId: row.avatarId,
    avatar: toNullableMediaDto(row.avatar),
    serviceId: row.serviceId,
    service: row.service,
    status: row.status,
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
