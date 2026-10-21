import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import type { SiteService } from './site.service.js'

export function createSiteController(service: SiteService) {
  return {
    getSite: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.getBundle())
    },
    getStructuredData: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.getStructuredData())
    },
  }
}

export type SiteController = ReturnType<typeof createSiteController>
