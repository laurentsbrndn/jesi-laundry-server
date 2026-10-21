import type { DbTransaction } from '../../core/db/transaction.js'

type AdminUsersDb = Pick<DbTransaction, 'adminUser'>

const adminUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
} as const

export interface AdminUserFilter {
  q?: string
  role?: 'OWNER' | 'EDITOR'
  isActive?: boolean
  skip: number
  take: number
}

export interface NewAdminUser {
  email: string
  name: string
  passwordHash: string
  role: 'OWNER' | 'EDITOR'
}

export interface AdminUserChanges {
  email?: string
  name?: string
  role?: 'OWNER' | 'EDITOR'
  isActive?: boolean
  passwordHash?: string
}

export function createAdminUsersRepository(client: AdminUsersDb) {
  return {
    async findPage(filter: AdminUserFilter) {
      const where = {
        ...(filter.role !== undefined && { role: filter.role }),
        ...(filter.isActive !== undefined && { isActive: filter.isActive }),
        ...(filter.q !== undefined && {
          OR: [
            { email: { contains: filter.q, mode: 'insensitive' as const } },
            { name: { contains: filter.q, mode: 'insensitive' as const } },
          ],
        }),
      } as const
      const [items, total] = await Promise.all([
        client.adminUser.findMany({
          where,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          skip: filter.skip,
          take: filter.take,
          select: adminUserSelect,
        }),
        client.adminUser.count({ where }),
      ])
      return { items, total }
    },

    findById(id: string, tx?: AdminUsersDb) {
      return (tx ?? client).adminUser.findUnique({ where: { id }, select: adminUserSelect })
    },

    findByEmail(email: string, tx?: AdminUsersDb) {
      return (tx ?? client).adminUser.findUnique({ where: { email }, select: adminUserSelect })
    },

    create(data: NewAdminUser, tx: AdminUsersDb) {
      return tx.adminUser.create({ data, select: adminUserSelect })
    },

    update(id: string, data: AdminUserChanges, tx: AdminUsersDb) {
      return tx.adminUser.update({ where: { id }, data, select: adminUserSelect })
    },

    async delete(id: string, tx: AdminUsersDb): Promise<void> {
      await tx.adminUser.delete({ where: { id }, select: { id: true } })
    },

    countActiveOwners(tx: AdminUsersDb): Promise<number> {
      return tx.adminUser.count({ where: { role: 'OWNER', isActive: true } })
    },
  }
}

export type AdminUsersRepository = ReturnType<typeof createAdminUsersRepository>
export type AdminUserRow = NonNullable<Awaited<ReturnType<AdminUsersRepository['findById']>>>
