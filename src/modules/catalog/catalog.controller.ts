import type { Request, Response } from 'express'
import { ok, paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { serviceSlugParams, servicesQuery } from './catalog.schema.js'
import type { CatalogService } from './catalog.service.js'

export const validateServicesQuery = validate({ query: servicesQuery })
export const validateServiceSlug = validate({ params: serviceSlugParams })

export function createCatalogController(service: CatalogService) {
  return {
    listCategories: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.listCategories())
    },
    listServices: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateServicesQuery.get(res)
      const { items, total } = await service.listServices(query)
      paginated(res, items, { page: query.page, pageSize: query.pageSize, total })
    },
    getService: async (_req: Request, res: Response): Promise<void> => {
      const { params } = validateServiceSlug.get(res)
      ok(res, await service.getService(params.slug))
    },
  }
}

export type CatalogController = ReturnType<typeof createCatalogController>
