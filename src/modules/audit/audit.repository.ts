import type { DbTransaction } from '../../core/db/transaction.js'

/** Both the Prisma client and an open transaction fit this shape. */
type AuditDb = Pick<DbTransaction, 'auditLog'>

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT'

export type AuditMetadata = Record<string, string | number | boolean | null | string[]>

export interface NewAuditLog {
  adminUserId: string | null
  action: AuditAction
  entityType: string
  entityId?: string | undefined
  metadata?: AuditMetadata | undefined
  ipHash?: string | undefined
}

export interface AuditFilter {
  entityType?: string
  adminUserId?: string
  from?: Date
  to?: Date
  skip: number
  take: number
}

export function createAuditRepository(client: AuditDb) {
  return {
    async create(entry: NewAuditLog, tx?: AuditDb): Promise<void> {
      await (tx ?? client).auditLog.create({
        data: {
          adminUserId: entry.adminUserId,
          action: entry.action,
          entityType: entry.entityType,
          ...(entry.entityId !== undefined && { entityId: entry.entityId }),
          ...(entry.metadata !== undefined && { metadata: entry.metadata }),
          ...(entry.ipHash !== undefined && { ipHash: entry.ipHash }),
        },
        select: { id: true },
      })
    },

    async findPage(filter: AuditFilter) {
      const where = {
        ...(filter.entityType !== undefined && { entityType: filter.entityType }),
        ...(filter.adminUserId !== undefined && { adminUserId: filter.adminUserId }),
        ...((filter.from !== undefined || filter.to !== undefined) && {
          createdAt: {
            ...(filter.from !== undefined && { gte: filter.from }),
            ...(filter.to !== undefined && { lte: filter.to }),
          },
        }),
      }
      const [items, total] = await Promise.all([
        client.auditLog.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: filter.skip,
          take: filter.take,
          select: {
            id: true,
            action: true,
            entityType: true,
            entityId: true,
            metadata: true,
            createdAt: true,
            adminUser: { select: { id: true, name: true, email: true } },
          },
        }),
        client.auditLog.count({ where }),
      ])
      return { items, total }
    },
  }
}

export type AuditRepository = ReturnType<typeof createAuditRepository>
export type AuditLogRow = Awaited<ReturnType<AuditRepository['findPage']>>['items'][number]
