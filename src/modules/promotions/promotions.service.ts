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
    async listActive(): Promise<PromotionDto[]> {
      const rows = await repository.findActiveAt(now())
      return rows.map(toPromotionDto)
    },
  }
}

export type PromotionsService = ReturnType<typeof createPromotionsService>
