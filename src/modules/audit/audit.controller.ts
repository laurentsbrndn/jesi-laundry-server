import type { Request, Response } from 'express'
import { paginated } from '../../core/http/response.js'
import { validate } from '../../core/middleware/validate.js'
import { auditLogsQuery } from './audit.schema.js'
import type { AuditService } from './audit.service.js'

export const validateAuditLogsQuery = validate({ query: auditLogsQuery })

export function createAuditController(service: AuditService) {
  return {
    list: async (_req: Request, res: Response): Promise<void> => {
      const { query } = validateAuditLogsQuery.get(res)
      const { items, total } = await service.list(query)
      paginated(res, items, { page: query.page, pageSize: query.pageSize, total })
    },
  }
}

export type AuditController = ReturnType<typeof createAuditController>
