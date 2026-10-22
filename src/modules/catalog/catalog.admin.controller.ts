import type { Request, Response } from 'express'
import { getActor } from '../../core/auth/actor.js'
import { created, noContent, ok, paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { reorderBody } from '../../core/utils/reorder.js'
import {
  createCategoryBody,
  createPriceBody,
  createServiceBody,
  idParams,
  listCategoriesQuery,
  listServicesQuery,
  reorderServicesBody,
  translationParams,
  updateCategoryBody,
  updatePriceBody,
  updateServiceBody,
} from './catalog.admin.schema.js'
import type { CatalogAdminService } from './catalog.admin.service.js'

export const validateListCategories = validate({ query: listCategoriesQuery })
export const validateCreateCategory = validate({ body: createCategoryBody })
export const validateUpdateCategory = validate({ params: idParams, body: updateCategoryBody })
export const validateReorder = validate({ body: reorderBody })
export const validateId = validate({ params: idParams })
export const validateListServices = validate({ query: listServicesQuery })
export const validateCreateService = validate({ body: createServiceBody })
export const validateUpdateService = validate({ params: idParams, body: updateServiceBody })
export const validateReorderServices = validate({ body: reorderServicesBody })
export const validateCreatePrice = validate({ params: idParams, body: createPriceBody })
export const validateUpdatePrice = validate({ params: idParams, body: updatePriceBody })
export const validateTranslation = validate({ params: translationParams })
export const validateReorderPrices = validate({ params: idParams, body: reorderBody })

/** `meta.warnings` is only present when there is something to warn about. */
const warningsMeta = (warnings: readonly unknown[]) =>
  warnings.length === 0 ? undefined : { warnings }

export function createCatalogAdminController(service: CatalogAdminService) {
  return {
    listCategories: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateListCategories.get(res)
      const { items, total } = await service.listCategories(query)
      paginated(res, items, { page: query.page, pageSize: query.pageSize, total })
    },
    getCategory: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.getCategory(validateId.get(res).params.id))
    },
    createCategory: async (req: Request, res: Response): Promise<void> => {
      created(
        res,
        await service.createCategory(getActor(req, res), validateCreateCategory.get(res).body),
      )
    },
    updateCategory: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdateCategory.get(res)
      ok(res, await service.updateCategory(getActor(req, res), params.id, body))
    },
    removeCategory: async (req: Request, res: Response): Promise<void> => {
      await service.removeCategory(getActor(req, res), validateId.get(res).params.id)
      noContent(res)
    },
    removeCategoryTranslation: async (req: Request, res: Response): Promise<void> => {
      const { params } = validateTranslation.get(res)
      await service.removeCategoryTranslation(getActor(req, res), params.id, params.locale)
      noContent(res)
    },
    reorderCategories: async (req: Request, res: Response): Promise<void> => {
      await service.reorderCategories(getActor(req, res), validateReorder.get(res).body.ids)
      noContent(res)
    },

    listServices: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateListServices.get(res)
      const { items, total } = await service.listServices(query)
      paginated(res, items, { page: query.page, pageSize: query.pageSize, total })
    },
    getService: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.getService(validateId.get(res).params.id))
    },
    createService: async (req: Request, res: Response): Promise<void> => {
      const { data, warnings } = await service.createService(
        getActor(req, res),
        validateCreateService.get(res).body,
      )
      created(res, data, warningsMeta(warnings))
    },
    updateService: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdateService.get(res)
      const { data, warnings } = await service.updateService(getActor(req, res), params.id, body)
      ok(res, data, warningsMeta(warnings))
    },
    removeService: async (req: Request, res: Response): Promise<void> => {
      await service.removeService(getActor(req, res), validateId.get(res).params.id)
      noContent(res)
    },
    removeServiceTranslation: async (req: Request, res: Response): Promise<void> => {
      const { params } = validateTranslation.get(res)
      await service.removeServiceTranslation(getActor(req, res), params.id, params.locale)
      noContent(res)
    },
    reorderServices: async (req: Request, res: Response): Promise<void> => {
      const { body } = validateReorderServices.get(res)
      await service.reorderServices(getActor(req, res), body.categoryId, body.ids)
      noContent(res)
    },

    listPrices: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.listPrices(validateId.get(res).params.id))
    },
    createPrice: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateCreatePrice.get(res)
      const { data, warnings } = await service.createPrice(getActor(req, res), params.id, body)
      created(res, data, warningsMeta(warnings))
    },
    updatePrice: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdatePrice.get(res)
      const { data, warnings } = await service.updatePrice(getActor(req, res), params.id, body)
      ok(res, data, warningsMeta(warnings))
    },
    removePrice: async (req: Request, res: Response): Promise<void> => {
      await service.removePrice(getActor(req, res), validateId.get(res).params.id)
      noContent(res)
    },
    removePriceTranslation: async (req: Request, res: Response): Promise<void> => {
      const { params } = validateTranslation.get(res)
      await service.removePriceTranslation(getActor(req, res), params.id, params.locale)
      noContent(res)
    },
    reorderPrices: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateReorderPrices.get(res)
      await service.reorderPrices(getActor(req, res), params.id, body.ids)
      noContent(res)
    },
  }
}

export type CatalogAdminController = ReturnType<typeof createCatalogAdminController>
