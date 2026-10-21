import type { Request, Response } from 'express'
import { ok } from '../../core/http/response.js'
import type { FaqsService } from './faqs.service.js'

export function createFaqsController(service: FaqsService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.list())
    },
  }
}

export type FaqsController = ReturnType<typeof createFaqsController>
