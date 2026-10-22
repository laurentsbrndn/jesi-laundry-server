import type { Request, Response } from 'express'
import { paginated } from '../../core/http/response.js'
import { getLocale, localeMeta } from '../../core/i18n/public-locale.js'
import { validate } from '../../core/middleware/validate.js'
import { galleryQuery } from './gallery.schema.js'
import type { GalleryService } from './gallery.service.js'

export const validateGalleryQuery = validate({ query: galleryQuery })

export function createGalleryController(service: GalleryService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateGalleryQuery.get(res)
      const { items, total } = await service.list(query, getLocale(res))
      paginated(
        res,
        items,
        { page: query.page, pageSize: query.pageSize, total },
        localeMeta(res, items),
      )
    },
  }
}

export type GalleryController = ReturnType<typeof createGalleryController>
