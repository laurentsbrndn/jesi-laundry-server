import { z } from 'zod'
import { paginationQuery } from '../../core/utils/pagination.js'

const isoDate = z.iso.datetime({ offset: true }).transform((value) => new Date(value))

export const auditLogsQuery = paginationQuery
  .extend({
    entityType: z.string().min(1).max(50).optional(),
    adminUserId: z.uuid().optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
  })
  .refine((query) => query.from === undefined || query.to === undefined || query.from <= query.to, {
    path: ['to'],
    error: '"to" must not be before "from"',
  })
