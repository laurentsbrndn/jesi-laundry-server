import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import { getLocale, localeMeta } from '../../core/i18n/public-locale.js'
import type { PromotionsService } from './promotions.service.js'

export function createPromotionsController(service: PromotionsService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      const data = await service.listActive(getLocale(res))
      ok(res, data, localeMeta(res, data))
    },
  }
}

export type PromotionsController = ReturnType<typeof createPromotionsController>
