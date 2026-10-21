import type { AuditLogRow } from './audit.repository.js'

/** `ipHash` is deliberately not part of the DTO. */
export interface AuditLogDto {
  id: string
  action: string
  entityType: string
  entityId: string | null
  metadata: unknown
  /** ISO 8601 UTC. */
  createdAt: string
  adminUser: { id: string; name: string; email: string } | null
}

export function toAuditLogDto(row: AuditLogRow): AuditLogDto {
  return {
    id: row.id,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    metadata: row.metadata,
    createdAt: row.createdAt.toISOString(),
    adminUser:
      row.adminUser === null
        ? null
        : { id: row.adminUser.id, name: row.adminUser.name, email: row.adminUser.email },
  }
}
