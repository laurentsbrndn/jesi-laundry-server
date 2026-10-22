import { toTranslationMap } from '../../core/i18n/pick.js'
import type { FaqAdminRow } from './faqs.admin.repository.js'

export interface FaqTextDto {
  question: string
  answer: string
}

export interface FaqAdminDto {
  id: string
  /** Every language that has a translation, keyed by language code. */
  translations: Record<string, FaqTextDto>
  isPublished: boolean
  sortOrder: number
  /** ISO 8601 UTC. */
  createdAt: string
  updatedAt: string
}

export function toFaqAdminDto(row: FaqAdminRow): FaqAdminDto {
  return {
    id: row.id,
    translations: toTranslationMap(row.translations, (text) => ({
      question: text.question,
      answer: text.answer,
    })),
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
