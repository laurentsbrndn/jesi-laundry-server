import { toPromotionDto, type PromotionDto } from './promotions.mapper.js'
import type { PromotionsRepository } from './promotions.repository.js'

interface PromotionsServiceDeps {
  repository: PromotionsRepository
  /** Injected so tests control "now". */
  now?: () => Date
}

export function createPromotionsService({
  repository,
  now = () => new Date(),
}: PromotionsServiceDeps) {
  return {
    async listActive(locale: string): Promise<PromotionDto[]> {
      const rows = await repository.findActiveAt(now(), locale)
      return rows.map((row) => toPromotionDto(row, locale))
    },
  }
}

export type PromotionsService = ReturnType<typeof createPromotionsService>
