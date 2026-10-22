import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import { getLocale, localeMeta } from '../../core/i18n/public-locale.js'
import type { FaqsService } from './faqs.service.js'

export function createFaqsController(service: FaqsService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      const data = await service.list(getLocale(res))
      ok(res, data, localeMeta(res, data))
    },
  }
}

export type FaqsController = ReturnType<typeof createFaqsController>
