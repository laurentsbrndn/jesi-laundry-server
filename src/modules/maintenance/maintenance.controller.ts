import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import type { MaintenanceService } from './maintenance.service.js'

export function createMaintenanceController(service: MaintenanceService) {
  return {
    cleanup: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.cleanup())
    },
  }
}

export type MaintenanceController = ReturnType<typeof createMaintenanceController>
