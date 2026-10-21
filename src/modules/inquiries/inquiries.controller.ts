import type { Request, Response } from 'express'
import { created } from '../../core/http/response.js'
import { getClientIp } from '../../core/http/client-ip.js'
import { validate } from '../../core/middleware/validate.js'
import { hashIp } from '../../core/security/hash.js'
import { toInquiryCreatedDto } from './inquiries.mapper.js'
import { createCreateInquiryBody } from './inquiries.schema.js'
import type { InquiriesService } from './inquiries.service.js'

export function createInquiriesController(service: InquiriesService, clock: () => Date) {
  const validateCreate = validate({ body: createCreateInquiryBody(clock) })

  return {
    validateCreate,
    create: async (req: Request, res: Response): Promise<void> => {
      const { body } = validateCreate.get(res)
      const ip = getClientIp(req)
      const inquiry = await service.create(body, {
        ip,
        ipHash: hashIp(ip),
        userAgent: req.get('user-agent'),
      })
      created(res, toInquiryCreatedDto(inquiry))
    },
  }
}

export type InquiriesController = ReturnType<typeof createInquiriesController>
