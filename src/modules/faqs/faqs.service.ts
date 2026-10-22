import { toFaqDto, type FaqDto } from './faqs.mapper.js'
import type { FaqsRepository } from './faqs.repository.js'

export function createFaqsService(repository: FaqsRepository) {
  return {
    async list(locale: string): Promise<FaqDto[]> {
      const rows = await repository.findPublished(locale)
      return rows.map((row) => toFaqDto(row, locale))
    },
  }
}

export type FaqsService = ReturnType<typeof createFaqsService>
