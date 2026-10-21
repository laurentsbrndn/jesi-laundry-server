import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { runInTransaction } from '../../src/core/db/transaction.js'
import { hashIp } from '../../src/core/security/hash.js'
import { hashPassword } from '../../src/core/security/password.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createAdminUsersRepository } from '../../src/modules/admin-users/admin-users.repository.js'
import { createAdminUsersService } from '../../src/modules/admin-users/admin-users.service.js'
import { sessionRevoker } from '../../src/modules/auth/index.js'
import { collectKeys } from '../helpers/app.js'
import {
  ALLOWED_ORIGIN,
  PASSWORD,
  SECRET_KEYS,
  createAdmin,
  createAdminTestApp,
  createSessionRow,
  login,
} from '../helpers/admin.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

const IP = '203.0.113.7'
const NEW_PASSWORD = 'a brand new passphrase'
const ID_NOT_FOUND = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

interface UserBody {
  id: string
  email: string
  name: string
  role: string
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
}

describe.skipIf(!hasTestDatabase)('admin users API (Neon test branch)', () => {
  let prisma: PrismaClient

  beforeAll(() => {
    prisma = createTestPrisma()
  })
  beforeEach(async () => {
    await resetDatabase(prisma)
  })
  afterAll(async () => {
    await prisma.$disconnect()
  })

  /** An OWNER with a ready session, plus helpers that call the API as that OWNER. */
  async function asOwner() {
    const owner = await createAdmin(prisma, {
      email: 'owner@example.id',
      name: 'Owner',
      role: 'OWNER',
    })
    const { cookie } = await createSessionRow(prisma, owner.id)
    const { app } = createAdminTestApp()
    const call = (method: 'get' | 'post' | 'patch' | 'delete', path: string, body?: unknown) => {
      const req = request(app)
        [method](`/api/v1/admin${path}`)
        .set('Cookie', cookie)
        .set('X-Real-IP', IP)
      return method === 'get' ? req : req.set('Origin', ALLOWED_ORIGIN).send(body as object)
    }
    return { owner, app, cookie, call }
  }

  const noSecrets = (body: unknown) => {
    const keys = collectKeys(body)
    for (const key of SECRET_KEYS) expect(keys.has(key), key).toBe(false)
  }

  describe('access control', () => {
    it('answers 401 without a session on every endpoint', async () => {
      const { app } = createAdminTestApp()
      const base = '/api/v1/admin/admin-users'
      const responses = await Promise.all([
        request(app).get(base),
        request(app).get(`${base}/${ID_NOT_FOUND}`),
        request(app).post(base).set('Origin', ALLOWED_ORIGIN).send({}),
        request(app).patch(`${base}/${ID_NOT_FOUND}`).set('Origin', ALLOWED_ORIGIN).send({}),
        request(app).delete(`${base}/${ID_NOT_FOUND}`).set('Origin', ALLOWED_ORIGIN),
        request(app)
          .post(`${base}/${ID_NOT_FOUND}/reset-password`)
          .set('Origin', ALLOWED_ORIGIN)
          .send({}),
      ])

      for (const res of responses) expect(res.status).toBe(401)
    })

    it('answers 403 for an EDITOR on every endpoint, and changes nothing', async () => {
      const editor = await createAdmin(prisma, { role: 'EDITOR' })
      const target = await createAdmin(prisma, { email: 'target@example.id' })
      const { cookie } = await createSessionRow(prisma, editor.id)
      const { app } = createAdminTestApp()
      const base = '/api/v1/admin/admin-users'
      const as = (req: request.Test) => req.set('Cookie', cookie).set('Origin', ALLOWED_ORIGIN)
      const responses = await Promise.all([
        as(request(app).get(base)),
        as(request(app).get(`${base}/${target.id}`)),
        as(
          request(app)
            .post(base)
            .send({ email: 'x@example.id', name: 'Xx', password: NEW_PASSWORD, role: 'OWNER' }),
        ),
        as(request(app).patch(`${base}/${editor.id}`).send({ role: 'OWNER' })),
        as(request(app).delete(`${base}/${target.id}`)),
        as(
          request(app).post(`${base}/${target.id}/reset-password`).send({ password: NEW_PASSWORD }),
        ),
      ])

      for (const res of responses) {
        expect(res.status).toBe(403)
        expect(res.body).toMatchObject({ error: { code: 'FORBIDDEN' } })
      }
      expect(await prisma.adminUser.count()).toBe(2)
      expect((await prisma.adminUser.findUniqueOrThrow({ where: { id: editor.id } })).role).toBe(
        'EDITOR',
      )
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it('requires the Origin header for writes even for an OWNER', async () => {
      const { app, cookie } = await asOwner()

      const res = await request(app)
        .post('/api/v1/admin/admin-users')
        .set('Cookie', cookie)
        .send({ email: 'x@example.id', name: 'Xx', password: NEW_PASSWORD, role: 'EDITOR' })

      expect(res.status).toBe(403)
      expect(await prisma.adminUser.count()).toBe(1)
    })
  })

  describe('listing and reading', () => {
    it('lists users with pagination and filters, without secrets', async () => {
      const { call } = await asOwner()
      await createAdmin(prisma, { email: 'budi@example.id', name: 'Budi', role: 'EDITOR' })
      await createAdmin(prisma, {
        email: 'siti@example.id',
        name: 'Siti',
        role: 'EDITOR',
        isActive: false,
      })

      const all = await call('get', '/admin-users')
      const editors = await call('get', '/admin-users?role=EDITOR')
      const inactive = await call('get', '/admin-users?isActive=false')
      const search = await call('get', '/admin-users?q=BUD')
      const paged = await call('get', '/admin-users?pageSize=2&page=2')

      const emails = (res: { body: unknown }) =>
        (res.body as { data: UserBody[] }).data.map((user) => user.email)
      expect((all.body as { meta: unknown }).meta).toEqual({
        page: 1,
        pageSize: 20,
        total: 3,
        totalPages: 1,
      })
      expect(emails(editors)).toEqual(['budi@example.id', 'siti@example.id'])
      expect(emails(inactive)).toEqual(['siti@example.id'])
      expect(emails(search)).toEqual(['budi@example.id'])
      expect(emails(paged)).toHaveLength(1)
      noSecrets(all.body)
    })

    it('returns one user, 404 for a missing one, and 400 for a malformed id', async () => {
      const { call, owner } = await asOwner()

      const found = await call('get', `/admin-users/${owner.id}`)
      const missing = await call('get', `/admin-users/${ID_NOT_FOUND}`)
      const malformed = await call('get', '/admin-users/123')

      expect((found.body as { data: UserBody }).data.email).toBe('owner@example.id')
      noSecrets(found.body)
      expect(missing.status).toBe(404)
      expect(malformed.status).toBe(400)
    })
  })

  describe('create', () => {
    it('creates an account the new user can log in with, and audits it', async () => {
      const { call, app, owner } = await asOwner()

      const res = await call('post', '/admin-users', {
        email: 'Staff@Example.ID',
        name: '  Budi   Santoso ',
        password: NEW_PASSWORD,
        role: 'EDITOR',
      })

      expect(res.status).toBe(201)
      expect((res.body as { data: UserBody }).data).toMatchObject({
        email: 'staff@example.id',
        name: 'Budi Santoso',
        role: 'EDITOR',
        isActive: true,
        lastLoginAt: null,
      })
      noSecrets(res.body)
      const createdId = (res.body as { data: UserBody }).data.id
      const stored = await prisma.adminUser.findUniqueOrThrow({ where: { id: createdId } })
      expect(stored.passwordHash.startsWith('$argon2id$')).toBe(true)
      expect(stored.passwordHash).not.toContain(NEW_PASSWORD)
      expect((await login(app, 'staff@example.id', NEW_PASSWORD)).status).toBe(200)
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'CREATE' } })
      expect(log).toMatchObject({
        adminUserId: owner.id,
        entityType: 'admin_user',
        entityId: createdId,
        metadata: { role: 'EDITOR' },
        ipHash: hashIp(IP),
      })
    })

    it('answers 409 for a duplicate email, whatever its case, and audits nothing', async () => {
      const { call } = await asOwner()
      await createAdmin(prisma, { email: 'staff@example.id' })

      const res = await call('post', '/admin-users', {
        email: 'STAFF@example.id',
        name: 'Dup',
        password: NEW_PASSWORD,
        role: 'EDITOR',
      })

      expect(res.status).toBe(409)
      expect((res.body as { error: { code: string } }).error.code).toBe('CONFLICT')
      expect(await prisma.adminUser.count()).toBe(2)
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it.each([
      ['a weak password', { password: 'short' }],
      ['an invalid role', { role: 'ROOT' }],
      ['an invalid email', { email: 'nope' }],
      ['a missing name', { name: undefined }],
    ])('rejects %s', async (_case, override) => {
      const { call } = await asOwner()

      const res = await call('post', '/admin-users', {
        email: 'staff@example.id',
        name: 'Staff',
        password: NEW_PASSWORD,
        role: 'EDITOR',
        ...override,
      })

      expect(res.status).toBe(400)
      expect(await prisma.adminUser.count()).toBe(1)
    })

    it('ignores fields the client must not set', async () => {
      const { call } = await asOwner()

      const res = await call('post', '/admin-users', {
        email: 'staff@example.id',
        name: 'Staff',
        password: NEW_PASSWORD,
        role: 'EDITOR',
        isActive: false,
        lastLoginAt: '2020-01-01T00:00:00.000Z',
        passwordHash: 'x',
      })

      expect((res.body as { data: UserBody }).data).toMatchObject({
        isActive: true,
        lastLoginAt: null,
      })
    })
  })

  describe('update', () => {
    it('renames, changes email and role, and audits the changed field names', async () => {
      const { call, owner } = await asOwner()
      const staff = await createAdmin(prisma, { email: 'staff@example.id', name: 'Staff' })

      const res = await call('patch', `/admin-users/${staff.id}`, {
        name: 'Renamed',
        email: 'Renamed@Example.id',
        role: 'OWNER',
      })

      expect(res.status).toBe(200)
      expect((res.body as { data: UserBody }).data).toMatchObject({
        name: 'Renamed',
        email: 'renamed@example.id',
        role: 'OWNER',
      })
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'UPDATE' } })
      expect(log).toMatchObject({
        adminUserId: owner.id,
        entityId: staff.id,
        metadata: { fields: ['email', 'name', 'role'], revokedSessions: false },
      })
    })

    it('deactivating a user ends all their sessions and blocks login', async () => {
      const { call, app } = await asOwner()
      const staff = await createAdmin(prisma, { email: 'staff@example.id' })
      const a = await createSessionRow(prisma, staff.id)
      await createSessionRow(prisma, staff.id)

      const res = await call('patch', `/admin-users/${staff.id}`, { isActive: false })

      expect(res.status).toBe(200)
      expect(await prisma.adminSession.count({ where: { adminUserId: staff.id } })).toBe(0)
      expect((await request(app).get('/api/v1/admin/auth/me').set('Cookie', a.cookie)).status).toBe(
        401,
      )
      expect((await login(app, 'staff@example.id', PASSWORD)).status).toBe(401)
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'UPDATE' } })
      expect(log.metadata).toEqual({ fields: ['isActive'], revokedSessions: true })
    })

    it('answers 409 for an email that is taken, and 404 for a missing user', async () => {
      const { call } = await asOwner()
      const staff = await createAdmin(prisma, { email: 'staff@example.id' })
      await createAdmin(prisma, { email: 'taken@example.id' })

      const taken = await call('patch', `/admin-users/${staff.id}`, { email: 'taken@example.id' })
      const missing = await call('patch', `/admin-users/${ID_NOT_FOUND}`, { name: 'Nobody' })

      expect(taken.status).toBe(409)
      expect(missing.status).toBe(404)
    })

    it.each([
      ['an empty body', {}],
      ['a password field', { password: NEW_PASSWORD }],
      ['an invalid role', { role: 'ROOT' }],
    ])('rejects %s', async (_case, body) => {
      const { call, owner } = await asOwner()

      expect((await call('patch', `/admin-users/${owner.id}`, body)).status).toBe(400)
    })

    it('stops an OWNER from demoting or deactivating themselves, but allows a rename', async () => {
      const { call, owner } = await asOwner()

      const demote = await call('patch', `/admin-users/${owner.id}`, { role: 'EDITOR' })
      const deactivate = await call('patch', `/admin-users/${owner.id}`, { isActive: false })
      const rename = await call('patch', `/admin-users/${owner.id}`, { name: 'Still Owner' })

      expect(demote.status).toBe(409)
      expect(deactivate.status).toBe(409)
      expect(rename.status).toBe(200)
      expect(await prisma.adminSession.count({ where: { adminUserId: owner.id } })).toBe(1)
    })

    it('lets one OWNER demote another while an active OWNER remains', async () => {
      const { call } = await asOwner()
      const second = await createAdmin(prisma, { role: 'OWNER' })

      const res = await call('patch', `/admin-users/${second.id}`, { role: 'EDITOR' })

      expect(res.status).toBe(200)
    })
  })

  describe('delete', () => {
    it('removes the user and their sessions, keeps their audit rows (author set to NULL), and audits it', async () => {
      const { call, owner } = await asOwner()
      const staff = await createAdmin(prisma, { email: 'staff@example.id', role: 'EDITOR' })
      await createSessionRow(prisma, staff.id)
      const earlier = await prisma.auditLog.create({
        data: { adminUserId: staff.id, action: 'CREATE', entityType: 'faq', entityId: 'f1' },
      })

      const res = await call('delete', `/admin-users/${staff.id}`)

      expect(res.status).toBe(204)
      expect(await prisma.adminUser.findUnique({ where: { id: staff.id } })).toBeNull()
      expect(await prisma.adminSession.count({ where: { adminUserId: staff.id } })).toBe(0)
      expect(
        (await prisma.auditLog.findUniqueOrThrow({ where: { id: earlier.id } })).adminUserId,
      ).toBeNull()
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'DELETE' } })
      expect(log).toMatchObject({
        adminUserId: owner.id,
        entityId: staff.id,
        metadata: { role: 'EDITOR' },
      })
    })

    it('refuses to delete yourself, and answers 404 for a missing user', async () => {
      const { call, owner } = await asOwner()

      const self = await call('delete', `/admin-users/${owner.id}`)
      const missing = await call('delete', `/admin-users/${ID_NOT_FOUND}`)

      expect(self.status).toBe(409)
      expect(missing.status).toBe(404)
      expect(await prisma.adminUser.findUnique({ where: { id: owner.id } })).not.toBeNull()
    })
  })

  describe('reset password', () => {
    it("sets the password the OWNER typed, ends that user's sessions, and audits without the password", async () => {
      const { call, app, owner } = await asOwner()
      const staff = await createAdmin(prisma, { email: 'staff@example.id' })
      const session = await createSessionRow(prisma, staff.id)

      const res = await call('post', `/admin-users/${staff.id}/reset-password`, {
        password: NEW_PASSWORD,
      })

      expect(res.status).toBe(204)
      expect(await prisma.adminSession.findUnique({ where: { id: session.session.id } })).toBeNull()
      expect((await login(app, 'staff@example.id', PASSWORD)).status).toBe(401)
      expect((await login(app, 'staff@example.id', NEW_PASSWORD)).status).toBe(200)
      const log = await prisma.auditLog.findFirstOrThrow({
        where: { action: 'UPDATE', entityId: staff.id },
      })
      expect(log).toMatchObject({
        adminUserId: owner.id,
        metadata: { fields: ['password'], revokedSessions: true },
      })
      expect(JSON.stringify(await prisma.auditLog.findMany())).not.toContain(NEW_PASSWORD)
    })

    it('rejects a weak password, refuses your own account, and answers 404 for a missing one', async () => {
      const { call, owner } = await asOwner()
      const staff = await createAdmin(prisma)

      expect(
        (await call('post', `/admin-users/${staff.id}/reset-password`, { password: 'short' }))
          .status,
      ).toBe(400)
      expect(
        (await call('post', `/admin-users/${owner.id}/reset-password`, { password: NEW_PASSWORD }))
          .status,
      ).toBe(409)
      expect(
        (
          await call('post', `/admin-users/${ID_NOT_FOUND}/reset-password`, {
            password: NEW_PASSWORD,
          })
        ).status,
      ).toBe(404)
    })
  })

  describe('audit rows commit together with the change', () => {
    it('rolls back the new user when writing the audit row fails', async () => {
      const owner = await createAdmin(prisma, { role: 'OWNER' })
      const service = createAdminUsersService({
        repository: createAdminUsersRepository(prisma),
        audit: { record: () => Promise.reject(new Error('audit store down')) },
        transaction: runInTransaction,
        sessions: sessionRevoker,
        hashPassword,
      })

      await expect(
        service.create(
          { id: owner.id, ipHash: hashIp(IP) },
          { email: 'ghost@example.id', name: 'Ghost', password: NEW_PASSWORD, role: 'EDITOR' },
        ),
      ).rejects.toThrowError('audit store down')

      expect(await prisma.adminUser.findUnique({ where: { email: 'ghost@example.id' } })).toBeNull()
    })

    it('rolls back a deactivation, including the session removal, when the audit row fails', async () => {
      const owner = await createAdmin(prisma, { role: 'OWNER' })
      const staff = await createAdmin(prisma)
      await createSessionRow(prisma, staff.id)
      const service = createAdminUsersService({
        repository: createAdminUsersRepository(prisma),
        audit: { record: () => Promise.reject(new Error('audit store down')) },
        transaction: runInTransaction,
        sessions: sessionRevoker,
        hashPassword,
      })

      await expect(
        service.update({ id: owner.id, ipHash: hashIp(IP) }, staff.id, { isActive: false }),
      ).rejects.toThrowError('audit store down')

      expect((await prisma.adminUser.findUniqueOrThrow({ where: { id: staff.id } })).isActive).toBe(
        true,
      )
      expect(await prisma.adminSession.count({ where: { adminUserId: staff.id } })).toBe(1)
    })
  })
})
