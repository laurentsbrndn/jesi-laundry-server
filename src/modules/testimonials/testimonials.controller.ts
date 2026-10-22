import type { Request, Response } from 'express'
import { paginated } from '../../core/http/response.js'
import { getLocale, localeMeta } from '../../core/i18n/public-locale.js'
import { validate } from '../../core/middleware/validate.js'
import { testimonialsQuery } from './testimonials.schema.js'
import type { TestimonialsService } from './testimonials.service.js'

export const validateTestimonialsQuery = validate({ query: testimonialsQuery })

export function createTestimonialsController(service: TestimonialsService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateTestimonialsQuery.get(res)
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

export type TestimonialsController = ReturnType<typeof createTestimonialsController>
