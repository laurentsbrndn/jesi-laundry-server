import { pino } from 'pino'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { UnauthenticatedError, ValidationError } from '../../core/errors/app-error.js'
import { hashSessionToken } from '../../core/security/session-token.js'
import { createAuthService, INVALID_CREDENTIALS_MESSAGE } from './auth.service.js'

const NOW = new Date('2026-10-21T03:00:00.000Z')
const MIN = 60 * 1000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const TX = { marker: 'tx' } as unknown as DbTransaction
const CONTEXT = { ipHash: 'h'.repeat(64), userAgent: 'Mozilla/5.0' }

const USER = {
  id: 'user-1',
  email: 'owner@example.id',
  name: 'Owner',
  role: 'OWNER' as const,
  isActive: true,
  passwordHash: 'hashed:correct horse battery',
}

function sessionRow(
  overrides: Partial<{ expiresAt: Date; lastUsedAt: Date; isActive: boolean }> = {},
) {
  return {
    id: 'session-1',
    expiresAt: overrides.expiresAt ?? new Date(NOW.getTime() + 5 * DAY),
    lastUsedAt: overrides.lastUsedAt ?? new Date(NOW.getTime() - MIN),
    adminUser: {
      id: USER.id,
      email: USER.email,
      name: USER.name,
      role: USER.role,
      isActive: overrides.isActive ?? true,
    },
  }
}

function setup(
  options: { user?: typeof USER | null; session?: ReturnType<typeof sessionRow> | null } = {},
) {
  const repository = {
    findUserByEmail: vi.fn().mockResolvedValue(options.user === undefined ? USER : options.user),
    findPasswordHash: vi.fn().mockResolvedValue(USER.passwordHash),
    findSessionByTokenHash: vi.fn().mockResolvedValue(options.session ?? null),
    createSession: vi.fn().mockResolvedValue({ id: 'session-new' }),
    markLogin: vi.fn().mockResolvedValue(undefined),
    extendSession: vi.fn().mockResolvedValue(undefined),
    touchSession: vi.fn().mockResolvedValue(undefined),
    deleteSession: vi.fn().mockResolvedValue(undefined),
    deleteAllSessions: vi.fn().mockResolvedValue(undefined),
    deleteOtherSessions: vi.fn().mockResolvedValue(undefined),
    updatePasswordHash: vi.fn().mockResolvedValue(undefined),
  }
  const record = vi.fn().mockResolvedValue(undefined)
  const verify = vi.fn((hash: string, password: string) =>
    Promise.resolve(hash === `hashed:${password}`),
  )
  const hash = vi.fn((password: string) => Promise.resolve(`hashed:${password}`))
  const transaction = vi.fn()
  const runTransaction: TransactionRunner = (work) => {
    transaction()
    return work(TX)
  }
  const logLines: string[] = []
  const service = createAuthService({
    repository,
    audit: { record },
    transaction: runTransaction,
    passwords: { hash, verify, dummyHash: () => Promise.resolve('hashed:dummy-secret') },
    sessionTtlDays: 7,
    clock: () => NOW,
    logger: pino({ level: 'warn' }, { write: (line: string) => logLines.push(line) }),
  })
  return { service, repository, record, verify, hash, transaction, logLines }
}

describe('auth service: login', () => {
  const credentials = { email: USER.email, password: 'correct horse battery' }

  it('creates a session whose stored value is the hash of the returned token', async () => {
    const { service, repository } = setup()

    const result = await service.login(credentials, CONTEXT)

    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(result.expiresAt).toEqual(new Date(NOW.getTime() + 7 * DAY))
    expect(result.user).toEqual({ id: 'user-1', email: USER.email, name: 'Owner', role: 'OWNER' })
    const [session] = repository.createSession.mock.calls[0] as [Record<string, unknown>]
    expect(session).toEqual({
      adminUserId: 'user-1',
      tokenHash: hashSessionToken(result.token),
      expiresAt: result.expiresAt,
      ipHash: CONTEXT.ipHash,
      userAgent: 'Mozilla/5.0',
    })
    expect(JSON.stringify(session)).not.toContain(result.token)
  })

  it('writes the session, the login time, and the LOGIN audit row in one transaction', async () => {
    const { service, repository, record, transaction } = setup()

    await service.login(credentials, CONTEXT)

    expect(transaction).toHaveBeenCalledOnce()
    expect(repository.createSession.mock.calls[0]?.[1]).toBe(TX)
    expect(repository.markLogin).toHaveBeenCalledWith('user-1', NOW, TX)
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: 'user-1',
        action: 'LOGIN',
        entityType: 'admin_session',
        entityId: 'session-new',
        ipHash: CONTEXT.ipHash,
      },
      TX,
    )
  })

  it('logs the hashed IP sources of a failed login, so the right header can be measured', async () => {
    const { service, logLines } = setup()
    const ipSources = { 'x-real-ip': 'a'.repeat(64), 'x-vercel-forwarded-for': null }

    await expect(
      service.login({ ...credentials, password: 'wrong' }, { ...CONTEXT, ipSources }),
    ).rejects.toBeInstanceOf(UnauthenticatedError)

    const entry = JSON.parse(logLines.at(-1) ?? '{}') as Record<string, unknown>
    expect(entry).toMatchObject({ msg: 'Failed admin login', ipHash: CONTEXT.ipHash, ipSources })
    expect(logLines.join('\n')).not.toContain('wrong')
    expect(logLines.join('\n')).not.toContain(USER.email)
  })

  it('logs nothing about the IP sources when the login succeeds', async () => {
    const { service, logLines } = setup()

    await service.login(credentials, { ...CONTEXT, ipSources: { socket: 'b'.repeat(64) } })

    expect(logLines).toEqual([])
  })

  it('issues a new token on every login', async () => {
    const { service } = setup()

    const [a, b] = await Promise.all([
      service.login(credentials, CONTEXT),
      service.login(credentials, CONTEXT),
    ])

    expect(a.token).not.toBe(b.token)
  })

  it('truncates the user agent to 512 characters and drops an empty one', async () => {
    const { service, repository } = setup()

    await service.login(credentials, { ...CONTEXT, userAgent: 'u'.repeat(600) })
    await service.login(credentials, { ...CONTEXT, userAgent: '' })

    expect(
      (repository.createSession.mock.calls[0]?.[0] as { userAgent: string }).userAgent,
    ).toHaveLength(512)
    expect(
      (repository.createSession.mock.calls[1]?.[0] as { userAgent?: string }).userAgent,
    ).toBeUndefined()
  })

  describe.each([
    [
      'a wrong password',
      { ...credentials, password: 'wrong password!!' },
      USER,
      'hashed:correct horse battery',
    ],
    ['an unknown email', credentials, null, 'hashed:dummy-secret'],
    ['an inactive account', credentials, { ...USER, isActive: false }, 'hashed:dummy-secret'],
  ])('with %s', (_case, input, user, expectedHash) => {
    it('fails with the one generic message, after exactly one password verify', async () => {
      const { service, verify, repository, record } = setup({ user })

      const error = await service.login(input, CONTEXT).catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(UnauthenticatedError)
      expect((error as UnauthenticatedError).code).toBe('UNAUTHENTICATED')
      expect((error as UnauthenticatedError).message).toBe(INVALID_CREDENTIALS_MESSAGE)
      expect(verify).toHaveBeenCalledTimes(1)
      expect(verify.mock.calls[0]?.[0]).toBe(expectedHash)
      expect(repository.createSession).not.toHaveBeenCalled()
      expect(record).not.toHaveBeenCalled()
    })
  })

  it('does not let the correct password of an inactive account succeed', async () => {
    const { service } = setup({ user: { ...USER, isActive: false } })

    await expect(service.login(credentials, CONTEXT)).rejects.toBeInstanceOf(UnauthenticatedError)
  })
})

describe('auth service: authenticate', () => {
  const TOKEN = 'a-session-token'

  it('looks the session up by the hash of the token, never the token', async () => {
    const { service, repository } = setup({ session: sessionRow() })

    await service.authenticate(TOKEN)

    expect(repository.findSessionByTokenHash).toHaveBeenCalledWith(hashSessionToken(TOKEN))
  })

  it('returns null for an unknown token', async () => {
    const { service } = setup({ session: null })

    await expect(service.authenticate(TOKEN)).resolves.toBeNull()
  })

  it('returns the admin and writes nothing for a healthy, recently used session', async () => {
    const { service, repository } = setup({ session: sessionRow() })

    const result = await service.authenticate(TOKEN)

    expect(result?.auth).toEqual({
      user: { id: 'user-1', email: USER.email, name: 'Owner', role: 'OWNER' },
      sessionId: 'session-1',
      expiresAt: NOW.getTime() + 5 * DAY,
    })
    expect(result?.renewedUntil).toBeUndefined()
    expect(repository.extendSession).not.toHaveBeenCalled()
    expect(repository.touchSession).not.toHaveBeenCalled()
  })

  it('rejects and deletes an expired session', async () => {
    const { service, repository } = setup({
      session: sessionRow({ expiresAt: new Date(NOW.getTime() - 1) }),
    })

    await expect(service.authenticate(TOKEN)).resolves.toBeNull()
    expect(repository.deleteSession).toHaveBeenCalledWith('session-1')
  })

  it('treats a session that ends exactly now as expired', async () => {
    const { service } = setup({ session: sessionRow({ expiresAt: NOW }) })

    await expect(service.authenticate(TOKEN)).resolves.toBeNull()
  })

  it('rejects and deletes the session of a deactivated user', async () => {
    const { service, repository } = setup({ session: sessionRow({ isActive: false }) })

    await expect(service.authenticate(TOKEN)).resolves.toBeNull()
    expect(repository.deleteSession).toHaveBeenCalledWith('session-1')
  })

  describe('sliding renewal (spec: less than 1 day remaining)', () => {
    it('renews to a full TTL when less than a day is left', async () => {
      const { service, repository } = setup({
        session: sessionRow({ expiresAt: new Date(NOW.getTime() + DAY - 1) }),
      })

      const result = await service.authenticate(TOKEN)

      const renewed = new Date(NOW.getTime() + 7 * DAY)
      expect(result?.renewedUntil).toEqual(renewed)
      expect(result?.auth.expiresAt).toBe(renewed.getTime())
      expect(repository.extendSession).toHaveBeenCalledWith('session-1', renewed, NOW)
    })

    it('does not renew with exactly one day left', async () => {
      const { service, repository } = setup({
        session: sessionRow({ expiresAt: new Date(NOW.getTime() + DAY) }),
      })

      const result = await service.authenticate(TOKEN)

      expect(result?.renewedUntil).toBeUndefined()
      expect(repository.extendSession).not.toHaveBeenCalled()
    })
  })

  describe('lastUsedAt throttle', () => {
    it('refreshes lastUsedAt when it is older than 15 minutes', async () => {
      const { service, repository } = setup({
        session: sessionRow({ lastUsedAt: new Date(NOW.getTime() - 16 * MIN) }),
      })

      await service.authenticate(TOKEN)

      expect(repository.touchSession).toHaveBeenCalledWith('session-1', NOW)
    })

    it('leaves it alone when it is fresher than 15 minutes', async () => {
      const { service, repository } = setup({
        session: sessionRow({ lastUsedAt: new Date(NOW.getTime() - 14 * MIN) }),
      })

      await service.authenticate(TOKEN)

      expect(repository.touchSession).not.toHaveBeenCalled()
    })
  })
})

describe('auth service: logout', () => {
  const TOKEN = 'a-session-token'
  let context: ReturnType<typeof setup>

  beforeEach(() => {
    context = setup({ session: sessionRow() })
  })

  it('does nothing without a token or for an unknown token', async () => {
    const none = setup({ session: null })

    await none.service.logout(undefined, CONTEXT)
    await none.service.logout(TOKEN, CONTEXT)

    expect(none.repository.deleteSession).not.toHaveBeenCalled()
    expect(none.record).not.toHaveBeenCalled()
  })

  it('deletes a valid session and audits LOGOUT in the same transaction', async () => {
    await context.service.logout(TOKEN, CONTEXT)

    expect(context.repository.deleteSession).toHaveBeenCalledWith('session-1', TX)
    expect(context.record).toHaveBeenCalledWith(
      {
        adminUserId: 'user-1',
        action: 'LOGOUT',
        entityType: 'admin_session',
        entityId: 'session-1',
        ipHash: CONTEXT.ipHash,
      },
      TX,
    )
  })

  it('deletes an already expired session without auditing a logout', async () => {
    const expired = setup({ session: sessionRow({ expiresAt: new Date(NOW.getTime() - 1) }) })

    await expired.service.logout(TOKEN, CONTEXT)

    expect(expired.repository.deleteSession).toHaveBeenCalledWith('session-1', TX)
    expect(expired.record).not.toHaveBeenCalled()
  })
})

describe('auth service: changePassword', () => {
  const input = {
    userId: 'user-1',
    sessionId: 'session-1',
    currentPassword: 'correct horse battery',
    newPassword: 'a brand new passphrase',
  }

  it('rejects a wrong current password as a validation error on that field, changing nothing', async () => {
    const { service, repository, record } = setup()

    const error = await service
      .changePassword({ ...input, currentPassword: 'not the password' }, CONTEXT)
      .catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ValidationError)
    expect((error as ValidationError).details).toEqual([
      { path: 'body.currentPassword', message: 'Incorrect password', code: 'custom' },
    ])
    expect(repository.updatePasswordHash).not.toHaveBeenCalled()
    expect(record).not.toHaveBeenCalled()
  })

  it('treats a vanished account like a wrong password', async () => {
    const { service, repository } = setup()
    repository.findPasswordHash.mockResolvedValue(null)

    await expect(service.changePassword(input, CONTEXT)).rejects.toBeInstanceOf(ValidationError)
  })

  it('stores the new hash, revokes the other sessions only, and audits without any secret', async () => {
    const { service, repository, record, hash, transaction } = setup()

    await service.changePassword(input, CONTEXT)

    expect(hash).toHaveBeenCalledWith('a brand new passphrase')
    expect(transaction).toHaveBeenCalledOnce()
    expect(repository.updatePasswordHash).toHaveBeenCalledWith(
      'user-1',
      'hashed:a brand new passphrase',
      TX,
    )
    expect(repository.deleteOtherSessions).toHaveBeenCalledWith('user-1', 'session-1', TX)
    expect(repository.deleteAllSessions).not.toHaveBeenCalled()
    expect(record).toHaveBeenCalledWith(
      {
        adminUserId: 'user-1',
        action: 'UPDATE',
        entityType: 'admin_user',
        entityId: 'user-1',
        metadata: { fields: ['password'], revokedOtherSessions: true },
        ipHash: CONTEXT.ipHash,
      },
      TX,
    )
    expect(JSON.stringify(record.mock.calls)).not.toContain('brand new')
    expect(JSON.stringify(record.mock.calls)).not.toContain('hashed:')
  })
})
