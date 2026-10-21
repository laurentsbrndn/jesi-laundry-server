import type { Request, Response } from 'express'
import { getActor } from '../../core/auth/actor.js'
import { ok } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { createUpdateBusinessProfileBody } from './business-profile.admin.schema.js'
import type { BusinessProfileAdminService } from './business-profile.admin.service.js'

export function createBusinessProfileAdminController(
  service: BusinessProfileAdminService,
  clock: () => Date,
) {
  const validateUpdate = validate({ body: createUpdateBusinessProfileBody(clock) })

  return {
    validateUpdate,
    get: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.get())
    },
    update: async (req: Request, res: Response): Promise<void> => {
      ok(res, await service.update(getActor(req, res), validateUpdate.get(res).body))
    },
  }
}

export type BusinessProfileAdminController = ReturnType<typeof createBusinessProfileAdminController>
