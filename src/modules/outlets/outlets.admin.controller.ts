import type { Request, Response } from 'express'
import { getActor } from '../../core/auth/actor.js'
import { created, noContent, ok, paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { reorderBody } from '../../core/utils/reorder.js'
import {
  createOutletBody,
  createServiceAreaBody,
  idParams,
  listOutletsQuery,
  operatingHoursBody,
  serviceAreaParams,
  updateOutletBody,
  updateServiceAreaBody,
} from './outlets.admin.schema.js'
import type { OutletsAdminService } from './outlets.admin.service.js'

export const validateList = validate({ query: listOutletsQuery })
export const validateId = validate({ params: idParams })
export const validateCreate = validate({ body: createOutletBody })
export const validateUpdate = validate({ params: idParams, body: updateOutletBody })
export const validateReorder = validate({ body: reorderBody })
export const validateHours = validate({ params: idParams, body: operatingHoursBody })
export const validateCreateArea = validate({ params: idParams, body: createServiceAreaBody })
export const validateReorderAreas = validate({ params: idParams, body: reorderBody })
export const validateAreaId = validate({ params: serviceAreaParams })
export const validateUpdateArea = validate({
  params: serviceAreaParams,
  body: updateServiceAreaBody,
})

/** `meta.warnings` is only present when there is something to warn about. */
const warningsMeta = (warnings: readonly unknown[]) =>
  warnings.length === 0 ? undefined : { warnings }

export function createOutletsAdminController(service: OutletsAdminService) {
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
    setPrimary: async (req: Request, res: Response): Promise<void> => {
      ok(res, await service.setPrimary(getActor(req, res), validateId.get(res).params.id))
    },
    replaceHours: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateHours.get(res)
      ok(res, await service.replaceOperatingHours(getActor(req, res), params.id, body))
    },
    reorder: async (req: Request, res: Response): Promise<void> => {
      await service.reorder(getActor(req, res), validateReorder.get(res).body.ids)
      noContent(res)
    },

    listAreas: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.listAreas(validateId.get(res).params.id))
    },
    createArea: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateCreateArea.get(res)
      created(res, await service.createArea(getActor(req, res), params.id, body))
    },
    updateArea: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdateArea.get(res)
      ok(res, await service.updateArea(getActor(req, res), params.id, body))
    },
    removeArea: async (req: Request, res: Response): Promise<void> => {
      await service.removeArea(getActor(req, res), validateAreaId.get(res).params.id)
      noContent(res)
    },
    reorderAreas: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateReorderAreas.get(res)
      await service.reorderAreas(getActor(req, res), params.id, body.ids)
      noContent(res)
    },
  }
}

export type OutletsAdminController = ReturnType<typeof createOutletsAdminController>
