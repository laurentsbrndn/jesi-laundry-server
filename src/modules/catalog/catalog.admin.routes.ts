import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import {
  type CatalogAdminController,
  validateCreateCategory,
  validateCreatePrice,
  validateCreateService,
  validateId,
  validateListCategories,
  validateListServices,
  validateReorder,
  validateReorderPrices,
  validateReorderServices,
  validateTranslation,
  validateUpdateCategory,
  validateUpdatePrice,
  validateUpdateService,
} from './catalog.admin.controller.js'

export function createCatalogAdminRouter(controller: CatalogAdminController): Router {
  const router = Router()
  const staff = requireRole('OWNER', 'EDITOR')

  router.get('/service-categories', staff, validateListCategories, controller.listCategories)
  router.post('/service-categories', staff, validateCreateCategory, controller.createCategory)
  // Declared before the :id routes so "reorder" is not read as an id.
  router.patch('/service-categories/reorder', staff, validateReorder, controller.reorderCategories)
  router.get('/service-categories/:id', staff, validateId, controller.getCategory)
  router.patch('/service-categories/:id', staff, validateUpdateCategory, controller.updateCategory)
  router.delete('/service-categories/:id', staff, validateId, controller.removeCategory)
  router.delete(
    '/service-categories/:id/translations/:locale',
    staff,
    validateTranslation,
    controller.removeCategoryTranslation,
  )

  router.get('/services', staff, validateListServices, controller.listServices)
  router.post('/services', staff, validateCreateService, controller.createService)
  router.patch('/services/reorder', staff, validateReorderServices, controller.reorderServices)
  router.get('/services/:id', staff, validateId, controller.getService)
  router.patch('/services/:id', staff, validateUpdateService, controller.updateService)
  router.delete('/services/:id', staff, validateId, controller.removeService)
  router.delete(
    '/services/:id/translations/:locale',
    staff,
    validateTranslation,
    controller.removeServiceTranslation,
  )

  router.get('/services/:id/prices', staff, validateId, controller.listPrices)
  router.post('/services/:id/prices', staff, validateCreatePrice, controller.createPrice)
  router.patch(
    '/services/:id/prices/reorder',
    staff,
    validateReorderPrices,
    controller.reorderPrices,
  )
  router.patch('/service-prices/:id', staff, validateUpdatePrice, controller.updatePrice)
  router.delete('/service-prices/:id', staff, validateId, controller.removePrice)
  router.delete(
    '/service-prices/:id/translations/:locale',
    staff,
    validateTranslation,
    controller.removePriceTranslation,
  )
  return router
}
