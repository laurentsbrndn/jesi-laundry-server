import type { AdminUserRow } from './admin-users.repository.js'

/** Never includes the password hash. */
export interface AdminUserDto {
  id: string
  email: string
  name: string
  role: 'OWNER' | 'EDITOR'
  isActive: boolean
  /** ISO 8601 UTC. */
  lastLoginAt: string | null
  createdAt: string
}

export function toAdminUserDto(row: AdminUserRow): AdminUserDto {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    isActive: row.isActive,
    lastLoginAt: row.lastLoginAt === null ? null : row.lastLoginAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  }
}
