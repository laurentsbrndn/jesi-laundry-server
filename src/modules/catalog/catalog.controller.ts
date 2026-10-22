import type { Request, Response } from 'express'
import { ok, paginated } from '../../core/http/response.js'
import { getLocale, localeMeta } from '../../core/i18n/public-locale.js'
import { validate } from '../../core/middleware/validate.js'
import { serviceSlugParams, servicesQuery } from './catalog.schema.js'
import type { CatalogService } from './catalog.service.js'

export const validateServicesQuery = validate({ query: servicesQuery })
export const validateServiceSlug = validate({ params: serviceSlugParams })

export function createCatalogController(service: CatalogService) {
  return {
    listCategories: async (_req: Request, res: Response): Promise<void> => {
      const data = await service.listCategories(getLocale(res))
      ok(res, data, localeMeta(res, data))
    },
    listServices: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateServicesQuery.get(res)
      const { items, total } = await service.listServices(query, getLocale(res))
      paginated(
        res,
        items,
        { page: query.page, pageSize: query.pageSize, total },
        localeMeta(res, items),
      )
    },
    getService: async (_req: Request, res: Response): Promise<void> => {
      const { params } = validateServiceSlug.get(res)
      const data = await service.getService(params.slug, getLocale(res))
      ok(res, data, localeMeta(res, data))
    },
  }
}

export type CatalogController = ReturnType<typeof createCatalogController>
