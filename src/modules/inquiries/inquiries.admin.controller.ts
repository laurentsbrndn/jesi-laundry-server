import type { Request, Response } from 'express'
import { getActor } from '../../core/auth/actor.js'
import { noContent, ok, paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { idParams, listInquiriesQuery, updateInquiryBody } from './inquiries.admin.schema.js'
import type { InquiriesAdminService } from './inquiries.admin.service.js'

export const validateList = validate({ query: listInquiriesQuery })
export const validateId = validate({ params: idParams })
export const validateUpdate = validate({ params: idParams, body: updateInquiryBody })

export function createInquiriesAdminController(service: InquiriesAdminService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateList.get(res)
      const { items, total } = await service.list(query)
      paginated(res, items, { page: query.page, pageSize: query.pageSize, total })
    },
    get: async (_req: Request, res: Response): Promise<void> => {
      ok(res, await service.get(validateId.get(res).params.id))
    },
    update: async (req: Request, res: Response): Promise<void> => {
      const { params, body } = validateUpdate.get(res)
      ok(res, await service.update(getActor(req, res), params.id, body))
    },
    remove: async (req: Request, res: Response): Promise<void> => {
      await service.remove(getActor(req, res), validateId.get(res).params.id)
      noContent(res)
    },
  }
}

export type InquiriesAdminController = ReturnType<typeof createInquiriesAdminController>
