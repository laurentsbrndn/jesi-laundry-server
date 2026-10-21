import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type { AuditService } from '../audit/index.js'
import { newPasswordSchema } from '../auth/index.js'
import { toAdminUserDto, type AdminUserDto } from './admin-users.mapper.js'
import type {
  AdminUserChanges,
  AdminUserRow,
  AdminUsersRepository,
} from './admin-users.repository.js'
import type { CreateAdminUserBody, UpdateAdminUserBody } from './admin-users.schema.js'

interface AdminUsersServiceDeps {
  repository: AdminUsersRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  sessions: { revokeAll: (userId: string, tx: DbTransaction) => Promise<void> }
  hashPassword: (password: string) => Promise<string>
}

/** The signed-in OWNER making the change, plus the hashed IP for the audit row. */
export interface Actor {
  id: string
  ipHash: string
}

export interface AdminUsersQuery {
  q?: string | undefined
  role?: 'OWNER' | 'EDITOR' | undefined
  isActive?: boolean | undefined
  page: number
  pageSize: number
}

const LAST_OWNER_MESSAGE = 'There must always be at least one active OWNER'

export function createAdminUsersService({
  repository,
  audit,
  transaction,
  sessions,
  hashPassword,
}: AdminUsersServiceDeps) {
  async function requireUser(id: string, tx?: DbTransaction): Promise<AdminUserRow> {
    const user = await repository.findById(id, tx)
    if (user === null) throw new NotFoundError('Admin user not found')
    return user
  }

  /** Throws unless another active OWNER would remain after `user` stops being one. */
  async function assertNotLastOwner(user: AdminUserRow, tx: DbTransaction): Promise<void> {
    if (user.role === 'OWNER' && user.isActive && (await repository.countActiveOwners(tx)) < 2) {
      throw new ConflictError(LAST_OWNER_MESSAGE)
    }
  }

  return {
    async list(query: AdminUsersQuery): Promise<{ items: AdminUserDto[]; total: number }> {
      const { items, total } = await repository.findPage({
        ...(query.q !== undefined && { q: query.q }),
        ...(query.role !== undefined && { role: query.role }),
        ...(query.isActive !== undefined && { isActive: query.isActive }),
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return { items: items.map(toAdminUserDto), total }
    },

    async get(id: string): Promise<AdminUserDto> {
      return toAdminUserDto(await requireUser(id))
    },

    async create(actor: Actor, input: CreateAdminUserBody): Promise<AdminUserDto> {
      const passwordHash = await hashPassword(input.password)
      const row = await transaction(async (tx) => {
        const created = await repository.create(
          { email: input.email, name: input.name, passwordHash, role: input.role },
          tx,
        )
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'CREATE',
            entityType: 'admin_user',
            entityId: created.id,
            metadata: { role: created.role },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return created
      })
      return toAdminUserDto(row)
    },

    async update(actor: Actor, id: string, input: UpdateAdminUserBody): Promise<AdminUserDto> {
      const row = await transaction(async (tx) => {
        const current = await requireUser(id, tx)
        const demotes = input.role !== undefined && input.role !== current.role
        const deactivates = input.isActive === false && current.isActive

        if (actor.id === id && (demotes || deactivates)) {
          throw new ConflictError('You cannot change your own role or deactivate your own account')
        }
        if ((demotes && current.role === 'OWNER') || deactivates) {
          await assertNotLastOwner(current, tx)
        }

        const changes: AdminUserChanges = {
          ...(input.email !== undefined && { email: input.email }),
          ...(input.name !== undefined && { name: input.name }),
          ...(input.role !== undefined && { role: input.role }),
          ...(input.isActive !== undefined && { isActive: input.isActive }),
        }
        const updated = await repository.update(id, changes, tx)
        if (deactivates) await sessions.revokeAll(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: 'admin_user',
            entityId: id,
            metadata: { fields: Object.keys(changes), revokedSessions: deactivates },
            ipHash: actor.ipHash,
          },
          tx,
        )
        return updated
      })
      return toAdminUserDto(row)
    },

    async remove(actor: Actor, id: string): Promise<void> {
      await transaction(async (tx) => {
        const current = await requireUser(id, tx)
        if (actor.id === id) throw new ConflictError('You cannot delete your own account')
        await assertNotLastOwner(current, tx)
        await repository.delete(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'DELETE',
            entityType: 'admin_user',
            entityId: id,
            metadata: { role: current.role },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },

    /**
     * Account recovery for the command line, with no signed-in actor (the audit row has no author and
     * `source: 'cli'`). Sets a new password, ends every session, and can re-enable a locked account.
     */
    async recoverAccount(input: {
      email: string
      password: string
      activate: boolean
    }): Promise<{ id: string; email: string; activated: boolean }> {
      const parsed = newPasswordSchema.safeParse(input.password)
      if (!parsed.success) {
        throw new ValidationError([
          {
            path: 'password',
            message: parsed.error.issues[0]?.message ?? 'Invalid password',
            code: 'custom',
          },
        ])
      }
      const user = await repository.findByEmail(input.email.trim().toLowerCase())
      if (user === null) throw new NotFoundError('Admin user not found')

      const passwordHash = await hashPassword(input.password)
      const activated = input.activate && !user.isActive
      await transaction(async (tx) => {
        await repository.update(user.id, { passwordHash, ...(activated && { isActive: true }) }, tx)
        await sessions.revokeAll(user.id, tx)
        await audit.record(
          {
            adminUserId: null,
            action: 'UPDATE',
            entityType: 'admin_user',
            entityId: user.id,
            metadata: {
              fields: activated ? ['password', 'isActive'] : ['password'],
              source: 'cli',
              activated,
            },
          },
          tx,
        )
      })
      return { id: user.id, email: user.email, activated }
    },

    /** The OWNER sets the new password; every session of that user ends. */
    async resetPassword(actor: Actor, id: string, password: string): Promise<void> {
      if (actor.id === id) {
        throw new ConflictError('Use the change password endpoint for your own account')
      }
      const passwordHash = await hashPassword(password)
      await transaction(async (tx) => {
        await requireUser(id, tx)
        await repository.update(id, { passwordHash }, tx)
        await sessions.revokeAll(id, tx)
        await audit.record(
          {
            adminUserId: actor.id,
            action: 'UPDATE',
            entityType: 'admin_user',
            entityId: id,
            metadata: { fields: ['password'], revokedSessions: true },
            ipHash: actor.ipHash,
          },
          tx,
        )
      })
    },
  }
}

export type AdminUsersService = ReturnType<typeof createAdminUsersService>
