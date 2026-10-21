import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import type { HealthService } from './health.service.js'

export function createHealthController(service: HealthService) {
  return {
    getHealth: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.getStatus())
    },
  }
}

export type HealthController = ReturnType<typeof createHealthController>
