import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import type { PromotionsService } from './promotions.service.js'

export function createPromotionsController(service: PromotionsService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.listActive())
    },
  }
}

export type PromotionsController = ReturnType<typeof createPromotionsController>
