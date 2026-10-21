import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/app-error.js'
import type { AdminUserRow, AdminUsersRepository } from './admin-users.repository.js'
import { createAdminUsersService } from './admin-users.service.js'

const TX = { marker: 'tx' } as unknown as DbTransaction
const CREATED = new Date('2026-10-01T00:00:00.000Z')
const ACTOR = { id: 'owner-1', ipHash: 'h'.repeat(64) }

function user(overrides: Partial<AdminUserRow> = {}): AdminUserRow {
  return {
    id: 'staff-1',
    email: 'staff@example.id',
    name: 'Staff',
    role: 'EDITOR',
    isActive: true,
    lastLoginAt: null,
    createdAt: CREATED,
    ...overrides,
  }
}

function setup(options: { users?: AdminUserRow[]; activeOwners?: number } = {}) {
  const users = new Map((options.users ?? [user()]).map((row) => [row.id, row]))
  const findByEmail = vi.fn((email: string) =>
    Promise.resolve([...users.values()].find((row) => row.email === email) ?? null),
  )
  const findById = vi.fn((id: string) => Promise.resolve(users.get(id) ?? null))
  const create = vi.fn((data: { email: string; name: string; role: 'OWNER' | 'EDITOR' }) =>
    Promise.resolve(user({ id: 'new-1', email: data.email, name: data.name, role: data.role })),
  )
  const update = vi.fn((id: string, changes: Partial<AdminUserRow>) =>
    Promise.resolve({ ...(users.get(id) as AdminUserRow), ...changes }),
  )
  const remove = vi.fn().mockResolvedValue(undefined)
  const countActiveOwners = vi.fn().mockResolvedValue(options.activeOwners ?? 2)
  const findPage = vi.fn().mockResolvedValue({ items: [...users.values()], total: users.size })
  const record = vi.fn().mockResolvedValue(undefined)
  const revokeAll = vi.fn().mockResolvedValue(undefined)
  const hashPassword = vi.fn((password: string) => Promise.resolve(`hashed:${password}`))
  const transaction = vi.fn()
  const runTransaction: TransactionRunner = (work) => {
    transaction()
    return work(TX)
  }
  const repository = {
    findPage,
    findById,
    findByEmail,
    create,
    update,
    delete: remove,
    countActiveOwners,
  } as unknown as AdminUsersRepository
  const service = createAdminUsersService({
    repository,
    audit: { record },
    transaction: runTransaction,
    sessions: { revokeAll },
    hashPassword,
  })
  return { service, findPage, create, update, remove, record, revokeAll, hashPassword, transaction }
}

const owner = (overrides: Partial<AdminUserRow> = {}) =>
  user({ id: 'owner-2', email: 'owner2@example.id', role: 'OWNER', ...overrides })

describe('admin users service: reading', () => {
  it('lists with skip and take and maps rows without secrets', async () => {
    const { service, findPage } = setup()

    const { items } = await service.list({ page: 3, pageSize: 10, role: 'EDITOR' })

    expect(findPage).toHaveBeenCalledWith({ role: 'EDITOR', skip: 20, take: 10 })
    expect(items[0]).toEqual({
      id: 'staff-1',
      email: 'staff@example.id',
      name: 'Staff',
      role: 'EDITOR',
      isActive: true,
      lastLoginAt: null,
      createdAt: CREATED.toISOString(),
    })
    expect(Object.keys(items[0] ?? {})).not.toContain('passwordHash')
  })

  it('throws NotFoundError for an unknown user', async () => {
    await expect(setup().service.get('missing')).rejects.toBeInstanceOf(NotFoundError)
  })
})

describe('admin users service: create', () => {
  const input = {
    email: 'new@example.id',
    name: 'New',
    password: 'a long enough password',
    role: 'EDITOR' as const,
  }

  it('hashes the password before the transaction and never stores or audits the plain one', async () => {
    const { service, create, record, hashPassword } = setup()

    const dto = await service.create(ACTOR, input)

    expect(hashPassword).toHaveBeenCalledWith('a long enough password')
    expect(create).toHaveBeenCalledWith(
      {
        email: 'new@example.id',
        name: 'New',
        passwordHash: 'hashed:a long enough password',
        role: 'EDITOR',
      },
      TX,
    )
    expect(dto).toMatchObject({ id: 'new-1', role: 'EDITOR' })
    expect(Object.keys(dto)).not.toContain('passwordHash')
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: 'owner-1',
        action: 'CREATE',
        entityType: 'admin_user',
        entityId: 'new-1',
        metadata: { role: 'EDITOR' },
        ipHash: ACTOR.ipHash,
      },
      TX,
    )
    expect(JSON.stringify(record.mock.calls)).not.toContain('long enough')
  })
})

describe('admin users service: update', () => {
  it('applies only the given fields and audits their names', async () => {
    const { service, update, record, revokeAll } = setup()

    await service.update(ACTOR, 'staff-1', { name: 'Renamed', role: 'EDITOR' })

    expect(update).toHaveBeenCalledWith('staff-1', { name: 'Renamed', role: 'EDITOR' }, TX)
    expect(revokeAll).not.toHaveBeenCalled()
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE',
        entityId: 'staff-1',
        metadata: { fields: ['name', 'role'], revokedSessions: false },
      }),
      TX,
    )
  })

  it('deactivating a user ends all of their sessions in the same transaction', async () => {
    const { service, revokeAll, record } = setup()

    await service.update(ACTOR, 'staff-1', { isActive: false })

    expect(revokeAll).toHaveBeenCalledWith('staff-1', TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: { fields: ['isActive'], revokedSessions: true } }),
      TX,
    )
  })

  it('does not revoke sessions when an already inactive user is "deactivated" again', async () => {
    const { service, revokeAll } = setup({ users: [user({ isActive: false })] })

    await service.update(ACTOR, 'staff-1', { isActive: false })

    expect(revokeAll).not.toHaveBeenCalled()
  })

  it('promotes an EDITOR to OWNER', async () => {
    const { service, update } = setup()

    await service.update(ACTOR, 'staff-1', { role: 'OWNER' })

    expect(update).toHaveBeenCalledWith('staff-1', { role: 'OWNER' }, TX)
  })

  it('throws NotFoundError for an unknown user and writes nothing', async () => {
    const { service, update, record } = setup()

    await expect(service.update(ACTOR, 'missing', { name: 'X' })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    expect(update).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
  })

  describe('guards', () => {
    it.each([
      ['demote', { role: 'EDITOR' as const }],
      ['deactivate', { isActive: false }],
    ])('an OWNER cannot %s themselves', async (_case, input) => {
      const { service, update } = setup({ users: [owner({ id: 'owner-1' })] })

      await expect(service.update(ACTOR, 'owner-1', input)).rejects.toBeInstanceOf(ConflictError)
      expect(update).not.toHaveBeenCalled()
    })

    it('an OWNER may still rename themselves', async () => {
      const { service, update } = setup({ users: [owner({ id: 'owner-1' })] })

      await service.update(ACTOR, 'owner-1', { name: 'New Name' })

      expect(update).toHaveBeenCalled()
    })

    it.each([
      ['demoting', { role: 'EDITOR' as const }],
      ['deactivating', { isActive: false }],
    ])('refuses %s the last active OWNER', async (_case, input) => {
      const { service, update, revokeAll } = setup({ users: [owner()], activeOwners: 1 })

      const error = await service.update(ACTOR, 'owner-2', input).catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ConflictError)
      expect((error as ConflictError).message).toBe(
        'There must always be at least one active OWNER',
      )
      expect(update).not.toHaveBeenCalled()
      expect(revokeAll).not.toHaveBeenCalled()
    })

    it('allows demoting an OWNER when another active OWNER remains', async () => {
      const { service, update } = setup({ users: [owner()], activeOwners: 2 })

      await service.update(ACTOR, 'owner-2', { role: 'EDITOR' })

      expect(update).toHaveBeenCalledWith('owner-2', { role: 'EDITOR' }, TX)
    })

    it('does not count an inactive OWNER as protected', async () => {
      const { service, update } = setup({ users: [owner({ isActive: false })], activeOwners: 1 })

      await service.update(ACTOR, 'owner-2', { role: 'EDITOR' })

      expect(update).toHaveBeenCalled()
    })
  })
})

describe('admin users service: remove', () => {
  it('deletes the user and audits the deletion', async () => {
    const { service, remove, record } = setup()

    await service.remove(ACTOR, 'staff-1')

    expect(remove).toHaveBeenCalledWith('staff-1', TX)
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: 'owner-1',
        action: 'DELETE',
        entityType: 'admin_user',
        entityId: 'staff-1',
        metadata: { role: 'EDITOR' },
        ipHash: ACTOR.ipHash,
      },
      TX,
    )
  })

  it('cannot delete yourself', async () => {
    const { service, remove } = setup({ users: [owner({ id: 'owner-1' })] })

    await expect(service.remove(ACTOR, 'owner-1')).rejects.toBeInstanceOf(ConflictError)
    expect(remove).not.toHaveBeenCalled()
  })

  it('cannot delete the last active OWNER', async () => {
    const { service, remove } = setup({ users: [owner()], activeOwners: 1 })

    await expect(service.remove(ACTOR, 'owner-2')).rejects.toBeInstanceOf(ConflictError)
    expect(remove).not.toHaveBeenCalled()
  })

  it('may delete an OWNER when another remains, and a missing user is a 404', async () => {
    const { service, remove } = setup({ users: [owner()], activeOwners: 2 })

    await service.remove(ACTOR, 'owner-2')
    await expect(service.remove(ACTOR, 'missing')).rejects.toBeInstanceOf(NotFoundError)
    expect(remove).toHaveBeenCalledTimes(1)
  })
})

describe('admin users service: reset password', () => {
  let context: ReturnType<typeof setup>

  beforeEach(() => {
    context = setup()
  })

  it('stores the new hash, ends every session, and audits without the password', async () => {
    const { service, update, revokeAll, record } = context

    await service.resetPassword(ACTOR, 'staff-1', 'a replacement passphrase')

    expect(update).toHaveBeenCalledWith(
      'staff-1',
      { passwordHash: 'hashed:a replacement passphrase' },
      TX,
    )
    expect(revokeAll).toHaveBeenCalledWith('staff-1', TX)
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE',
        entityId: 'staff-1',
        metadata: { fields: ['password'], revokedSessions: true },
      }),
      TX,
    )
    expect(JSON.stringify(record.mock.calls)).not.toContain('replacement')
  })

  it('refuses to reset your own password (use the change password endpoint)', async () => {
    const own = setup({ users: [owner({ id: 'owner-1' })] })

    await expect(
      own.service.resetPassword(ACTOR, 'owner-1', 'a replacement passphrase'),
    ).rejects.toBeInstanceOf(ConflictError)
    expect(own.update).not.toHaveBeenCalled()
  })

  it('answers 404 for an unknown user without revoking anything', async () => {
    await expect(
      context.service.resetPassword(ACTOR, 'missing', 'a replacement passphrase'),
    ).rejects.toBeInstanceOf(NotFoundError)
    expect(context.revokeAll).not.toHaveBeenCalled()
  })
})

describe('admin users service: recoverAccount (command line)', () => {
  const input = { email: 'Staff@Example.ID', password: 'a replacement passphrase', activate: false }

  it('sets the new password, ends every session, and audits it as a CLI action without an author', async () => {
    const { service, update, revokeAll, record, hashPassword } = setup()

    const result = await service.recoverAccount(input)

    expect(result).toEqual({ id: 'staff-1', email: 'staff@example.id', activated: false })
    expect(hashPassword).toHaveBeenCalledWith('a replacement passphrase')
    expect(update).toHaveBeenCalledWith(
      'staff-1',
      { passwordHash: 'hashed:a replacement passphrase' },
      TX,
    )
    expect(revokeAll).toHaveBeenCalledWith('staff-1', TX)
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: null,
        action: 'UPDATE',
        entityType: 'admin_user',
        entityId: 'staff-1',
        metadata: { fields: ['password'], source: 'cli', activated: false },
      },
      TX,
    )
    expect(JSON.stringify(record.mock.calls)).not.toContain('replacement')
  })

  it('looks the account up by lowercased email', async () => {
    const { service } = setup()

    await expect(
      service.recoverAccount({ ...input, email: '  STAFF@example.id ' }),
    ).resolves.toBeDefined()
  })

  it('re-enables a deactivated account only when asked', async () => {
    const inactive = () => setup({ users: [user({ isActive: false })] })
    const without = inactive()
    const withActivate = inactive()

    await without.service.recoverAccount(input)
    const result = await withActivate.service.recoverAccount({ ...input, activate: true })

    expect(without.update).toHaveBeenCalledWith(
      'staff-1',
      { passwordHash: 'hashed:a replacement passphrase' },
      TX,
    )
    expect(withActivate.update).toHaveBeenCalledWith(
      'staff-1',
      { passwordHash: 'hashed:a replacement passphrase', isActive: true },
      TX,
    )
    expect(result.activated).toBe(true)
    expect(withActivate.record).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: { fields: ['password', 'isActive'], source: 'cli', activated: true },
      }),
      TX,
    )
  })

  it('does not report activation for an account that was already active', async () => {
    const { service, update } = setup()

    const result = await service.recoverAccount({ ...input, activate: true })

    expect(result.activated).toBe(false)
    expect(update).toHaveBeenCalledWith(
      'staff-1',
      { passwordHash: 'hashed:a replacement passphrase' },
      TX,
    )
  })

  it('refuses an unknown account before hashing or writing anything', async () => {
    const { service, hashPassword, update, revokeAll, record } = setup()

    await expect(
      service.recoverAccount({ ...input, email: 'nobody@example.id' }),
    ).rejects.toBeInstanceOf(NotFoundError)
    expect(hashPassword).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
    expect(revokeAll).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
  })

  it.each([
    ['too short', 'short'],
    ['too long', 'x'.repeat(129)],
    ['empty', ''],
  ])('rejects a password that is %s without touching anything', async (_case, password) => {
    const { service, hashPassword, update } = setup()

    await expect(service.recoverAccount({ ...input, password })).rejects.toBeInstanceOf(
      ValidationError,
    )
    expect(hashPassword).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })
})
