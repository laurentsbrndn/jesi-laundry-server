import { toFaqDto, type FaqDto } from './faqs.mapper.js'
import type { FaqsRepository } from './faqs.repository.js'

export function createFaqsService(repository: FaqsRepository) {
  return {
    async list(): Promise<FaqDto[]> {
      const rows = await repository.findPublished()
      return rows.map(toFaqDto)
    },
  }
}

export type FaqsService = ReturnType<typeof createFaqsService>
