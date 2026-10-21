import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createMemoryRateLimiter } from '../../src/core/rate-limit/memory-rate-limiter.js'
import type { RateLimiter } from '../../src/core/rate-limit/rate-limiter.js'
import { hashIp } from '../../src/core/security/hash.js'
import { runInTransaction } from '../../src/core/db/transaction.js'
import { logger } from '../../src/core/logger.js'
import {
  getDummyPasswordHash,
  hashPassword,
  verifyPassword,
} from '../../src/core/security/password.js'
import { hashSessionToken } from '../../src/core/security/session-token.js'
import { createAuthRepository } from '../../src/modules/auth/auth.repository.js'
import { createAuthService } from '../../src/modules/auth/auth.service.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'
import { collectKeys } from '../helpers/app.js'
import {
  ALLOWED_ORIGIN,
  COOKIE_NAME,
  DAY,
  PASSWORD,
  SECRET_KEYS,
  cookieValue,
  createAdmin,
  createAdminTestApp,
  createSessionRow,
  login,
  setCookieLine,
} from '../helpers/admin.js'

const IP = '203.0.113.7'

describe.skipIf(!hasTestDatabase)('admin auth (Neon test branch)', () => {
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

  const noSecrets = (body: unknown) => {
    const keys = collectKeys(body)
    for (const key of SECRET_KEYS) expect(keys.has(key), key).toBe(false)
  }

  describe('POST /admin/auth/login', () => {
    it('signs in, returns only the public user fields, and sets a hardened cookie', async () => {
      const admin = await createAdmin(prisma, {
        email: 'owner@example.id',
        name: 'Owner',
        role: 'OWNER',
      })
      const { app } = createAdminTestApp()

      const res = await login(app, 'owner@example.id', PASSWORD)

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe('no-store')
      expect(res.body).toEqual({
        data: { user: { id: admin.id, email: 'owner@example.id', name: 'Owner', role: 'OWNER' } },
      })
      noSecrets(res.body)
      const line = setCookieLine(res)
      expect(line).toContain('HttpOnly')
      expect(line).toContain('Path=/api/v1/admin')
      expect(line).toContain('SameSite=Lax')
      expect(line).not.toContain('Secure')
      // The lifetime follows the server-side expiry, so it may be a second short of 7 days.
      expect(line).toMatch(/Max-Age=(604800|604799)\b/)
    })

    it('stores only the hash of the token, plus hashed IP and user agent', async () => {
      const admin = await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })
      const { app } = createAdminTestApp()

      const res = await login(app, 'owner@example.id', PASSWORD, IP)
      const token = cookieValue(setCookieLine(res))
      const sessions = await prisma.adminSession.findMany()

      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
      expect(sessions).toHaveLength(1)
      const [session] = sessions
      expect(session).toMatchObject({
        adminUserId: admin.id,
        tokenHash: hashSessionToken(token),
        ipHash: hashIp(IP),
        userAgent: 'IntegrationTest/1.0',
      })
      expect(session?.tokenHash).toMatch(/^[0-9a-f]{64}$/)
      expect(JSON.stringify(session)).not.toContain(token)
      expect(JSON.stringify(session)).not.toContain(IP)
      const remaining = (session?.expiresAt.getTime() ?? 0) - Date.now()
      expect(remaining).toBeGreaterThan(6.99 * DAY)
      expect(remaining).toBeLessThanOrEqual(7 * DAY)
      expect(
        (await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } })).lastLoginAt,
      ).toBeInstanceOf(Date)
    })

    it('audits the login with the user, the session, and the hashed IP', async () => {
      const admin = await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })
      const { app } = createAdminTestApp()

      await login(app, 'owner@example.id', PASSWORD, IP)
      const [log] = await prisma.auditLog.findMany()
      const session = await prisma.adminSession.findFirstOrThrow()

      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'LOGIN',
        entityType: 'admin_session',
        entityId: session.id,
        ipHash: hashIp(IP),
      })
    })

    it('matches the email case-insensitively', async () => {
      await createAdmin(prisma, { email: 'owner@example.id' })
      const { app } = createAdminTestApp()

      expect((await login(app, 'OWNER@Example.ID', PASSWORD)).status).toBe(200)
    })

    it('issues a different token for every login', async () => {
      await createAdmin(prisma, { email: 'owner@example.id' })
      const { app } = createAdminTestApp()

      const a = cookieValue(setCookieLine(await login(app, 'owner@example.id', PASSWORD)))
      const b = cookieValue(setCookieLine(await login(app, 'owner@example.id', PASSWORD)))

      expect(a).not.toBe(b)
      expect(await prisma.adminSession.count()).toBe(2)
    })

    describe('failures are indistinguishable', () => {
      it('wrong password, unknown email, and inactive user get the same status and message', async () => {
        await createAdmin(prisma, { email: 'active@example.id' })
        await createAdmin(prisma, { email: 'inactive@example.id', isActive: false })
        const { app } = createAdminTestApp({
          loginLimiter: createMemoryRateLimiter({ limit: 100, windowMs: 60_000 }),
        })

        const wrongPassword = await login(app, 'active@example.id', 'definitely wrong password')
        const unknownEmail = await login(app, 'nobody@example.id', PASSWORD)
        const inactive = await login(app, 'inactive@example.id', PASSWORD)

        for (const res of [wrongPassword, unknownEmail, inactive]) {
          expect(res.status).toBe(401)
          expect(res.headers['cache-control']).toBe('no-store')
          expect(setCookieLine(res)).toBeUndefined()
          expect(res.body).toMatchObject({
            error: { code: 'UNAUTHENTICATED', message: 'Invalid email or password' },
          })
          expect(Object.keys((res.body as { error: object }).error).sort()).toEqual([
            'code',
            'message',
            'requestId',
          ])
        }
        expect(await prisma.adminSession.count()).toBe(0)
        expect(await prisma.auditLog.count()).toBe(0)
      })

      it('takes about as long for an unknown email as for a wrong password', async () => {
        await createAdmin(prisma, { email: 'active@example.id' })
        const { app } = createAdminTestApp({
          loginLimiter: createMemoryRateLimiter({ limit: 100, windowMs: 60_000 }),
        })
        const time = async (email: string) => {
          const start = performance.now()
          await login(app, email, 'definitely wrong password')
          return performance.now() - start
        }
        await time('active@example.id') // warm up the connection and argon2

        const known = Math.min(await time('active@example.id'), await time('active@example.id'))
        const unknown = Math.min(await time('nobody@example.id'), await time('nobody2@example.id'))

        // Both paths run one argon2 verify, so neither may be dramatically faster than the other.
        expect(unknown).toBeGreaterThan(known * 0.4)
      })
    })

    it.each([
      ['a missing password', { email: 'owner@example.id' }],
      ['an invalid email', { email: 'nope', password: PASSWORD }],
      ['an empty body', {}],
      ['an oversized password', { email: 'owner@example.id', password: 'x'.repeat(300) }],
    ])('rejects %s with VALIDATION_ERROR', async (_case, body) => {
      const { app } = createAdminTestApp()

      const res = await request(app)
        .post('/api/v1/admin/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send(body)

      expect(res.status).toBe(400)
      expect((res.body as { error: { code: string } }).error.code).toBe('VALIDATION_ERROR')
    })

    describe('CSRF: the Origin check', () => {
      it.each([
        ['no Origin header', undefined],
        ['another site', 'https://evil.example'],
        ['the literal null origin', 'null'],
      ])('refuses a login with %s and creates nothing', async (_case, origin) => {
        await createAdmin(prisma, { email: 'owner@example.id' })
        const { app } = createAdminTestApp()
        const req = request(app).post('/api/v1/admin/auth/login')
        const res = await (origin === undefined ? req : req.set('Origin', origin)).send({
          email: 'owner@example.id',
          password: PASSWORD,
        })

        expect(res.status).toBe(403)
        expect(res.body).toMatchObject({ error: { code: 'FORBIDDEN' } })
        expect(setCookieLine(res)).toBeUndefined()
        expect(await prisma.adminSession.count()).toBe(0)
      })
    })

    describe('rate limit (5 per 15 minutes per IP)', () => {
      it('answers 429 with Retry-After on the sixth attempt, even with the right password', async () => {
        await createAdmin(prisma, { email: 'owner@example.id' })
        const { app } = createAdminTestApp()

        for (let i = 0; i < 5; i += 1) {
          expect((await login(app, 'owner@example.id', 'wrong password!!!', IP)).status).toBe(401)
        }
        const blocked = await login(app, 'owner@example.id', PASSWORD, IP)

        expect(blocked.status).toBe(429)
        expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0)
        expect(blocked.body).toMatchObject({ error: { code: 'RATE_LIMITED' } })
        expect(await prisma.adminSession.count()).toBe(0)
        expect((await login(app, 'owner@example.id', PASSWORD, '198.51.100.9')).status).toBe(200)
      })

      it('fails closed: with the limiter store down, login is refused instead of unlimited', async () => {
        await createAdmin(prisma, { email: 'owner@example.id' })
        const broken: RateLimiter = { limit: () => Promise.reject(new Error('redis down')) }
        const { app } = createAdminTestApp({ loginLimiter: broken })

        const res = await login(app, 'owner@example.id', PASSWORD)

        expect(res.status).toBe(429)
        expect(setCookieLine(res)).toBeUndefined()
        expect(await prisma.adminSession.count()).toBe(0)
      })
    })
  })

  describe('GET /admin/auth/me and sessions', () => {
    it('returns the signed-in admin and the session expiry', async () => {
      const admin = await createAdmin(prisma, { email: 'editor@example.id', role: 'EDITOR' })
      const { cookie } = await createSessionRow(prisma, admin.id)
      const { app } = createAdminTestApp()

      const res = await request(app).get('/api/v1/admin/auth/me').set('Cookie', cookie)

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe('no-store')
      expect(res.body).toMatchObject({
        data: { user: { id: admin.id, email: 'editor@example.id', role: 'EDITOR' } },
      })
      expect(
        new Date(
          (res.body as { data: { session: { expiresAt: string } } }).data.session.expiresAt,
        ).getTime(),
      ).toBeGreaterThan(Date.now())
      noSecrets(res.body)
    })

    it('works with a full login round trip (cookie from login is accepted)', async () => {
      await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })
      const { app } = createAdminTestApp()
      const loggedIn = await login(app, 'owner@example.id', PASSWORD)

      const me = await request(app)
        .get('/api/v1/admin/auth/me')
        .set('Cookie', `${COOKIE_NAME}=${cookieValue(setCookieLine(loggedIn))}`)

      expect(me.status).toBe(200)
    })

    it.each([
      ['no cookie', undefined],
      ['a garbage token', `${COOKIE_NAME}=not-a-real-token`],
      ['a malformed cookie header', 'junk;;; =; jl_session'],
      ['an empty token', `${COOKIE_NAME}=`],
    ])('answers 401 with %s', async (_case, cookie) => {
      const { app } = createAdminTestApp()
      const req = request(app).get('/api/v1/admin/auth/me')

      const res = await (cookie === undefined ? req : req.set('Cookie', cookie))

      expect(res.status).toBe(401)
      expect(res.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } })
    })

    it('answers 401, removes the row, and clears the cookie for an expired session', async () => {
      const admin = await createAdmin(prisma)
      const { cookie, session } = await createSessionRow(prisma, admin.id, {
        expiresAt: new Date(Date.now() - 1000),
      })
      const { app } = createAdminTestApp()

      const res = await request(app).get('/api/v1/admin/auth/me').set('Cookie', cookie)

      expect(res.status).toBe(401)
      expect(setCookieLine(res)).toMatch(/Expires=Thu, 01 Jan 1970/)
      expect(await prisma.adminSession.findUnique({ where: { id: session.id } })).toBeNull()
    })

    it('stops honoring the session of a user who has been deactivated', async () => {
      const admin = await createAdmin(prisma)
      const { cookie, session } = await createSessionRow(prisma, admin.id)
      await prisma.adminUser.update({ where: { id: admin.id }, data: { isActive: false } })
      const { app } = createAdminTestApp()

      const res = await request(app).get('/api/v1/admin/auth/me').set('Cookie', cookie)

      expect(res.status).toBe(401)
      expect(await prisma.adminSession.findUnique({ where: { id: session.id } })).toBeNull()
    })

    it('reads the role live, so a demotion takes effect on the next request', async () => {
      const admin = await createAdmin(prisma, { role: 'OWNER' })
      const { cookie } = await createSessionRow(prisma, admin.id)
      const { app } = createAdminTestApp()
      await prisma.adminUser.update({ where: { id: admin.id }, data: { role: 'EDITOR' } })

      const res = await request(app).get('/api/v1/admin/auth/me').set('Cookie', cookie)

      expect((res.body as { data: { user: { role: string } } }).data.user.role).toBe('EDITOR')
    })

    describe('sliding renewal', () => {
      it('renews a session with less than one day left to a full TTL and re-issues the cookie', async () => {
        const admin = await createAdmin(prisma)
        const { cookie, session } = await createSessionRow(prisma, admin.id, {
          expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
        })
        const { app } = createAdminTestApp()

        const res = await request(app).get('/api/v1/admin/auth/me').set('Cookie', cookie)
        const renewed = await prisma.adminSession.findUniqueOrThrow({ where: { id: session.id } })

        expect(res.status).toBe(200)
        expect(renewed.expiresAt.getTime() - Date.now()).toBeGreaterThan(6.99 * DAY)
        const line = setCookieLine(res)
        expect(line).toContain(`${COOKIE_NAME}=${cookie.split('=')[1]}`)
        expect(line).toMatch(/Max-Age=60\d{4}/)
      })

      it('leaves a session with more than a day left alone', async () => {
        const admin = await createAdmin(prisma)
        const expiresAt = new Date(Date.now() + 3 * DAY)
        const { cookie, session } = await createSessionRow(prisma, admin.id, { expiresAt })
        const { app } = createAdminTestApp()

        const res = await request(app).get('/api/v1/admin/auth/me').set('Cookie', cookie)
        const after = await prisma.adminSession.findUniqueOrThrow({ where: { id: session.id } })

        expect(after.expiresAt).toEqual(expiresAt)
        expect(setCookieLine(res)).toBeUndefined()
      })

      it('refreshes lastUsedAt only when it is older than 15 minutes', async () => {
        const admin = await createAdmin(prisma)
        const stale = await createSessionRow(prisma, admin.id, {
          lastUsedAt: new Date(Date.now() - 20 * 60 * 1000),
        })
        const fresh = await createSessionRow(prisma, admin.id, {
          lastUsedAt: new Date(Date.now() - 60 * 1000),
        })
        const { app } = createAdminTestApp()

        await request(app).get('/api/v1/admin/auth/me').set('Cookie', stale.cookie)
        await request(app).get('/api/v1/admin/auth/me').set('Cookie', fresh.cookie)
        const [staleAfter, freshAfter] = await Promise.all([
          prisma.adminSession.findUniqueOrThrow({ where: { id: stale.session.id } }),
          prisma.adminSession.findUniqueOrThrow({ where: { id: fresh.session.id } }),
        ])

        expect(Date.now() - staleAfter.lastUsedAt.getTime()).toBeLessThan(60 * 1000)
        expect(freshAfter.lastUsedAt).toEqual(fresh.session.lastUsedAt)
      })
    })
  })

  describe('POST /admin/auth/logout', () => {
    it('deletes the session, clears the cookie, audits the logout, and ends access', async () => {
      const admin = await createAdmin(prisma, { role: 'OWNER' })
      const { cookie, session } = await createSessionRow(prisma, admin.id)
      const { app } = createAdminTestApp()

      const res = await request(app)
        .post('/api/v1/admin/auth/logout')
        .set('Origin', ALLOWED_ORIGIN)
        .set('X-Real-IP', IP)
        .set('Cookie', cookie)

      expect(res.status).toBe(204)
      expect(setCookieLine(res)).toMatch(/Expires=Thu, 01 Jan 1970/)
      expect(await prisma.adminSession.findUnique({ where: { id: session.id } })).toBeNull()
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'LOGOUT',
        entityType: 'admin_session',
        entityId: session.id,
        ipHash: hashIp(IP),
      })
      expect((await request(app).get('/api/v1/admin/auth/me').set('Cookie', cookie)).status).toBe(
        401,
      )
    })

    it('still answers 204 and clears the cookie without a session or with an expired one', async () => {
      const admin = await createAdmin(prisma)
      const expired = await createSessionRow(prisma, admin.id, {
        expiresAt: new Date(Date.now() - 1000),
      })
      const { app } = createAdminTestApp()

      const none = await request(app)
        .post('/api/v1/admin/auth/logout')
        .set('Origin', ALLOWED_ORIGIN)
      const stale = await request(app)
        .post('/api/v1/admin/auth/logout')
        .set('Origin', ALLOWED_ORIGIN)
        .set('Cookie', expired.cookie)

      expect(none.status).toBe(204)
      expect(stale.status).toBe(204)
      expect(setCookieLine(stale)).toMatch(/Expires=Thu, 01 Jan 1970/)
      expect(await prisma.adminSession.count()).toBe(0)
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it('requires an allowed Origin and keeps the session otherwise', async () => {
      const admin = await createAdmin(prisma)
      const { cookie, session } = await createSessionRow(prisma, admin.id)
      const { app } = createAdminTestApp()

      const res = await request(app).post('/api/v1/admin/auth/logout').set('Cookie', cookie)

      expect(res.status).toBe(403)
      expect(await prisma.adminSession.findUnique({ where: { id: session.id } })).not.toBeNull()
    })
  })

  describe('PATCH /admin/auth/password', () => {
    const NEW_PASSWORD = 'a brand new passphrase'
    const patch = (
      app: ReturnType<typeof createAdminTestApp>['app'],
      cookie: string,
      body: unknown,
    ) =>
      request(app)
        .patch('/api/v1/admin/auth/password')
        .set('Origin', ALLOWED_ORIGIN)
        .set('X-Real-IP', IP)
        .set('Cookie', cookie)
        .send(body as object)

    it('changes the password, revokes other sessions, keeps this one, and audits without secrets', async () => {
      const admin = await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })
      const other = await createAdmin(prisma, { email: 'other@example.id' })
      const current = await createSessionRow(prisma, admin.id)
      const elsewhere = await createSessionRow(prisma, admin.id)
      const othersSession = await createSessionRow(prisma, other.id)
      const { app } = createAdminTestApp({
        loginLimiter: createMemoryRateLimiter({ limit: 100, windowMs: 60_000 }),
      })

      const res = await patch(app, current.cookie, {
        currentPassword: PASSWORD,
        newPassword: NEW_PASSWORD,
      })

      expect(res.status).toBe(204)
      expect(
        await prisma.adminSession.findUnique({ where: { id: current.session.id } }),
      ).not.toBeNull()
      expect(
        await prisma.adminSession.findUnique({ where: { id: elsewhere.session.id } }),
      ).toBeNull()
      expect(
        await prisma.adminSession.findUnique({ where: { id: othersSession.session.id } }),
      ).not.toBeNull()
      expect((await login(app, 'owner@example.id', PASSWORD)).status).toBe(401)
      expect((await login(app, 'owner@example.id', NEW_PASSWORD)).status).toBe(200)
      const [log] = await prisma.auditLog.findMany({ where: { action: 'UPDATE' } })
      expect(log).toMatchObject({
        adminUserId: admin.id,
        entityType: 'admin_user',
        entityId: admin.id,
        metadata: { fields: ['password'], revokedOtherSessions: true },
        ipHash: hashIp(IP),
      })
      const stored = JSON.stringify(await prisma.auditLog.findMany())
      expect(stored).not.toContain(NEW_PASSWORD)
      expect(stored).not.toContain(PASSWORD)
      expect(stored).not.toContain('argon2')
    })

    it('rejects a wrong current password as VALIDATION_ERROR (not 401) and changes nothing', async () => {
      const admin = await createAdmin(prisma)
      const { cookie } = await createSessionRow(prisma, admin.id)
      const before = (await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } }))
        .passwordHash
      const { app } = createAdminTestApp()

      const res = await patch(app, cookie, {
        currentPassword: 'not my password',
        newPassword: NEW_PASSWORD,
      })

      expect(res.status).toBe(400)
      expect(
        (res.body as { error: { code: string; details: { path: string }[] } }).error.code,
      ).toBe('VALIDATION_ERROR')
      expect((res.body as { error: { details: { path: string }[] } }).error.details[0]?.path).toBe(
        'body.currentPassword',
      )
      expect(
        (await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } })).passwordHash,
      ).toBe(before)
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it.each([
      [
        'a new password shorter than 12 characters',
        { currentPassword: PASSWORD, newPassword: 'short' },
      ],
      [
        'a new password equal to the current one',
        { currentPassword: PASSWORD, newPassword: PASSWORD },
      ],
      ['a missing current password', { newPassword: NEW_PASSWORD }],
    ])('rejects %s', async (_case, body) => {
      const admin = await createAdmin(prisma)
      const { cookie } = await createSessionRow(prisma, admin.id)
      const { app } = createAdminTestApp()

      expect((await patch(app, cookie, body)).status).toBe(400)
    })

    it('needs a session and an allowed Origin', async () => {
      const admin = await createAdmin(prisma)
      const { cookie } = await createSessionRow(prisma, admin.id)
      const { app } = createAdminTestApp()
      const body = { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }

      const anonymous = await request(app)
        .patch('/api/v1/admin/auth/password')
        .set('Origin', ALLOWED_ORIGIN)
        .send(body)
      const noOrigin = await request(app)
        .patch('/api/v1/admin/auth/password')
        .set('Cookie', cookie)
        .send(body)

      expect(anonymous.status).toBe(401)
      expect(noOrigin.status).toBe(403)
    })

    it('limits guesses of the current password per admin (5 per 15 minutes, fails closed)', async () => {
      const admin = await createAdmin(prisma)
      const { cookie } = await createSessionRow(prisma, admin.id)
      const { app } = createAdminTestApp()

      for (let i = 0; i < 5; i += 1) {
        expect(
          (
            await patch(app, cookie, {
              currentPassword: `guess ${i} guess`,
              newPassword: NEW_PASSWORD,
            })
          ).status,
        ).toBe(400)
      }
      const blocked = await patch(app, cookie, {
        currentPassword: PASSWORD,
        newPassword: NEW_PASSWORD,
      })

      expect(blocked.status).toBe(429)
      const broken = createAdminTestApp({
        passwordLimiter: { limit: () => Promise.reject(new Error('down')) },
      })
      expect(
        (await patch(broken.app, cookie, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }))
          .status,
      ).toBe(429)
    })
  })

  it('unknown admin paths answer 401 without a session and 404 with one, never cacheable', async () => {
    const admin = await createAdmin(prisma)
    const { cookie } = await createSessionRow(prisma, admin.id)
    const { app } = createAdminTestApp()

    const anonymous = await request(app).get('/api/v1/admin/nothing-here')
    const signedIn = await request(app).get('/api/v1/admin/nothing-here').set('Cookie', cookie)

    expect(anonymous.status).toBe(401)
    expect(signedIn.status).toBe(404)
    expect(signedIn.headers['cache-control']).toBe('no-store')
  })

  it('rolls back the session and the login time when the audit row cannot be written', async () => {
    const admin = await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })
    const service = createAuthService({
      repository: createAuthRepository(prisma),
      audit: { record: () => Promise.reject(new Error('audit store down')) },
      transaction: runInTransaction,
      passwords: { hash: hashPassword, verify: verifyPassword, dummyHash: getDummyPasswordHash },
      sessionTtlDays: 7,
      logger,
    })

    await expect(
      service.login({ email: 'owner@example.id', password: PASSWORD }, { ipHash: hashIp(IP) }),
    ).rejects.toThrowError('audit store down')

    expect(await prisma.adminSession.count()).toBe(0)
    expect(
      (await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } })).lastLoginAt,
    ).toBeNull()
  })
})
