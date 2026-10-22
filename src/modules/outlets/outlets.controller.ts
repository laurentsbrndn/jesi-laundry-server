import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import { getLocale, localeMeta } from '../../core/i18n/public-locale.js'
import { validate } from '../../core/middleware/validate.js'
import { outletSlugParams } from './outlets.schema.js'
import type { OutletsService } from './outlets.service.js'

export const validateOutletSlug = validate({ params: outletSlugParams })

export function createOutletsController(service: OutletsService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      const data = await service.list(getLocale(res))
      ok(res, data, localeMeta(res, data))
    },
    getBySlug: async (_req: Request, res: Response): Promise<void> => {
      const { params } = validateOutletSlug.get(res)
      const data = await service.getBySlug(params.slug, getLocale(res))
      ok(res, data, localeMeta(res, data))
    },
  }
}

export type OutletsController = ReturnType<typeof createOutletsController>
