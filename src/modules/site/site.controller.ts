import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import { getLocale, localeMeta } from '../../core/i18n/public-locale.js'
import type { SiteService } from './site.service.js'

export function createSiteController(service: SiteService) {
  return {
    getSite: async (_req: Request, res: Response): Promise<void> => {
      const data = await service.getBundle(getLocale(res))
      ok(res, data, localeMeta(res, data))
    },
    getStructuredData: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.getStructuredData(getLocale(res)), localeMeta(res, null))
    },
  }
}

export type SiteController = ReturnType<typeof createSiteController>
