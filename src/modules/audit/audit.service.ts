import type { DbTransaction } from '../../core/db/transaction.js'
import { toAuditLogDto, type AuditLogDto } from './audit.mapper.js'
import type { AuditRepository, NewAuditLog } from './audit.repository.js'

export interface AuditLogQuery {
  entityType?: string | undefined
  adminUserId?: string | undefined
  from?: Date | undefined
  to?: Date | undefined
  page: number
  pageSize: number
}

export function createAuditService(repository: AuditRepository) {
  return {
    /**
     * Writes one audit row. Pass the transaction of the change being audited, so both commit or roll
     * back together. `metadata` holds field names and ids only, never values like passwords.
     */
    record(entry: NewAuditLog, tx?: DbTransaction): Promise<void> {
      return repository.create(entry, tx)
    },

    async list(query: AuditLogQuery): Promise<{ items: AuditLogDto[]; total: number }> {
      const { items, total } = await repository.findPage({
        ...(query.entityType !== undefined && { entityType: query.entityType }),
        ...(query.adminUserId !== undefined && { adminUserId: query.adminUserId }),
        ...(query.from !== undefined && { from: query.from }),
        ...(query.to !== undefined && { to: query.to }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toAuditLogDto), total }
    },
  }
}

export type AuditService = ReturnType<typeof createAuditService>
