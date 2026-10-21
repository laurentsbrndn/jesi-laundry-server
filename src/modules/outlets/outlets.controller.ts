import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { outletSlugParams } from './outlets.schema.js'
import type { OutletsService } from './outlets.service.js'

export const validateOutletSlug = validate({ params: outletSlugParams })

export function createOutletsController(service: OutletsService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.list())
    },
    getBySlug: async (_req: Request, res: Response): Promise<void> => {
      const { params } = validateOutletSlug.get(res)
      ok(res, await service.getBySlug(params.slug))
    },
  }
}

export type OutletsController = ReturnType<typeof createOutletsController>
