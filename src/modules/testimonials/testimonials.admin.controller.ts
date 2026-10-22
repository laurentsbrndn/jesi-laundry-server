import type { Request, Response } from 'express'
import { getActor } from '../../core/auth/actor.js'
import { created, noContent, ok, paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { reorderBody } from '../../core/utils/reorder.js'
import {
  createTestimonialBody,
  idParams,
  listTestimonialsQuery,
  translationParams,
  updateTestimonialBody,
  updateTestimonialStatusBody,
} from './testimonials.admin.schema.js'
import type { TestimonialsAdminService } from './testimonials.admin.service.js'

export const validateList = validate({ query: listTestimonialsQuery })
export const validateId = validate({ params: idParams })
export const validateCreate = validate({ body: createTestimonialBody })
export const validateUpdate = validate({ params: idParams, body: updateTestimonialBody })
export const validateStatus = validate({ params: idParams, body: updateTestimonialStatusBody })
export const validateTranslation = validate({ params: translationParams })
export const validateReorder = validate({ body: reorderBody })

export function createTestimonialsAdminController(service: TestimonialsAdminService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateList.get(res)
      const { items, total } = await service.list(query)
      paginated(res, items, { page: query.page, pageSize: query.pageSize, total })
    },
    get: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.get(validateId.get(res).params.id))
    },
    create: async (req: Request, res: Response): Promise<void> => {
      created(res, await service.create(getActor(req, res), validateCreate.get(res).body))
    },
    update: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdate.get(res)
      ok(res, await service.update(getActor(req, res), params.id, body))
    },
    updateStatus: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateStatus.get(res)
      ok(res, await service.updateStatus(getActor(req, res), params.id, body.status))
    },
    remove: async (req: Request, res: Response): Promise<void> => {
      await service.remove(getActor(req, res), validateId.get(res).params.id)
      noContent(res)
    },
    removeTranslation: async (req: Request, res: Response): Promise<void> => {
      const { params } = validateTranslation.get(res)
      await service.removeTranslation(getActor(req, res), params.id, params.locale)
      noContent(res)
    },
    reorder: async (req: Request, res: Response): Promise<void> => {
      await service.reorder(getActor(req, res), validateReorder.get(res).body.ids)
      noContent(res)
    },
  }
}

export type TestimonialsAdminController = ReturnType<typeof createTestimonialsAdminController>
