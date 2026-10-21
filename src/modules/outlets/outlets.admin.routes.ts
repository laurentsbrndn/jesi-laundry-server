import { Router } from 'express'
import { requireRole } from '../../core/middleware/require-role.js'
import {
  type OutletsAdminController,
  validateAreaId,
  validateCreate,
  validateCreateArea,
  validateHours,
  validateId,
  validateList,
  validateReorder,
  validateReorderAreas,
  validateUpdate,
  validateUpdateArea,
} from './outlets.admin.controller.js'

export function createOutletsAdminRouter(controller: OutletsAdminController): Router {
  const router = Router()
  // Roles are set per route: outlets are OWNER only, service areas are open to EDITOR as well.
  const owner = requireRole('OWNER')
  const staff = requireRole('OWNER', 'EDITOR')

  router.get('/outlets', owner, validateList, controller.list)
  router.post('/outlets', owner, validateCreate, controller.create)
  // Declared before /outlets/:id so "reorder" is not read as an id.
  router.patch('/outlets/reorder', owner, validateReorder, controller.reorder)
  router.get('/outlets/:id', owner, validateId, controller.get)
  router.patch('/outlets/:id', owner, validateUpdate, controller.update)
  router.delete('/outlets/:id', owner, validateId, controller.remove)
  router.post('/outlets/:id/set-primary', owner, validateId, controller.setPrimary)
  router.put('/outlets/:id/operating-hours', owner, validateHours, controller.replaceHours)

  router.get('/outlets/:id/service-areas', staff, validateId, controller.listAreas)
  router.post('/outlets/:id/service-areas', staff, validateCreateArea, controller.createArea)
  router.patch(
    '/outlets/:id/service-areas/reorder',
    staff,
    validateReorderAreas,
    controller.reorderAreas,
  )
  router.patch('/service-areas/:id', staff, validateUpdateArea, controller.updateArea)
  router.delete('/service-areas/:id', staff, validateAreaId, controller.removeArea)
  return router
}
