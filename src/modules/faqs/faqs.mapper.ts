import { createTranslationPicker } from '../../core/i18n/pick.js'
import type { FaqRow } from './faqs.repository.js'

export interface FaqDto {
  id: string
  question: string
  answer: string
  /** True when the text is in the default language because the requested one is missing. */
  fallback: boolean
}

export function toFaqDto(row: FaqRow, locale: string): FaqDto {
  const picker = createTranslationPicker(locale)
  const text = picker.pick(row.translations)
  return { id: row.id, question: text.question, answer: text.answer, fallback: picker.fellBack }
}
