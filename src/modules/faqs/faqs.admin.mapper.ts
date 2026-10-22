import type { FaqAdminRow } from './faqs.admin.repository.js'

export interface FaqAdminDto {
  id: string
  question: string
  answer: string
  isPublished: boolean
  sortOrder: number
  /** ISO 8601 UTC. */
  createdAt: string
  updatedAt: string
}

export function toFaqAdminDto(row: FaqAdminRow): FaqAdminDto {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer,
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
