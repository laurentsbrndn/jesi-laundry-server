import type { Request, Response } from 'express'
import { getActor } from '../../core/auth/actor.js'
import { created, noContent, ok, paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { reorderBody } from '../../core/utils/reorder.js'
import {
  createPromotionBody,
  idParams,
  listPromotionsQuery,
  translationParams,
  updatePromotionBody,
} from './promotions.admin.schema.js'
import type { PromotionsAdminService } from './promotions.admin.service.js'

export const validateList = validate({ query: listPromotionsQuery })
export const validateId = validate({ params: idParams })
export const validateCreate = validate({ body: createPromotionBody })
export const validateUpdate = validate({ params: idParams, body: updatePromotionBody })
export const validateTranslation = validate({ params: translationParams })
export const validateReorder = validate({ body: reorderBody })

/** `meta.warnings` is only present when there is something to warn about. */
const warningsMeta = (warnings: readonly unknown[]) =>
  warnings.length === 0 ? undefined : { warnings }

export function createPromotionsAdminController(service: PromotionsAdminService) {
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
      const { data, warnings } = await service.create(
        getActor(req, res),
        validateCreate.get(res).body,
      )
      created(res, data, warningsMeta(warnings))
    },
    update: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdate.get(res)
      const { data, warnings } = await service.update(getActor(req, res), params.id, body)
      ok(res, data, warningsMeta(warnings))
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

export type PromotionsAdminController = ReturnType<typeof createPromotionsAdminController>
