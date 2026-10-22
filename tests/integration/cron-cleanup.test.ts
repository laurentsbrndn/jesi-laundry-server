import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { runInTransaction } from '../../src/core/db/transaction.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { auditService } from '../../src/modules/audit/index.js'
import { createMaintenanceController } from '../../src/modules/maintenance/maintenance.controller.js'
import { createMaintenanceInternalRouter } from '../../src/modules/maintenance/maintenance.internal.routes.js'
import { createMaintenanceRepository } from '../../src/modules/maintenance/maintenance.repository.js'
import { createMaintenanceService } from '../../src/modules/maintenance/maintenance.service.js'
import { createTestApp } from '../helpers/app.js'
import { createAdmin, createSessionRow } from '../helpers/admin.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

const SECRET = 'cron-secret-'.padEnd(40, 'x')
const NOW = new Date('2030-06-01T00:00:00.000Z')
const DAY = 24 * 60 * 60 * 1000
const ago = (days: number, extraMs = 0) => new Date(NOW.getTime() - days * DAY - extraMs)
const PATH = '/api/v1/internal/cron/cleanup'

type Status = 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED' | 'SPAM'

describe.skipIf(!hasTestDatabase)('GET /api/v1/internal/cron/cleanup (Neon test branch)', () => {
  let prisma: PrismaClient
  let counter = 0

  beforeAll(() => {
    prisma = createTestPrisma()
  })
  beforeEach(async () => {
    await resetDatabase(prisma)
  })
  afterAll(async () => {
    await prisma.$disconnect()
  })

  function build(retention = { spamDays: 30, closedDays: 365 }, clock: () => Date = () => NOW) {
    const service = createMaintenanceService({
      repository: createMaintenanceRepository(),
      audit: auditService,
      transaction: runInTransaction,
      retention,
      logger: { info: () => undefined },
      clock,
    })
    return createTestApp({
      internalRouter: createMaintenanceInternalRouter(createMaintenanceController(service), SECRET),
    })
  }

  const call = (app: ReturnType<typeof build>) =>
    request(app).get(PATH).set('Authorization', `Bearer ${SECRET}`)

  function createInquiry(status: Status, updatedAt: Date) {
    counter += 1
    return prisma.inquiry.create({
      data: {
        name: `Pelanggan ${counter}`,
        phone: '+6281200000000',
        message: `Pesan ${counter}`,
        status,
        createdAt: updatedAt,
        updatedAt,
      },
    })
  }

  const remaining = async () =>
    (await prisma.inquiry.findMany({ orderBy: { createdAt: 'asc' } })).map((row) => row.id)

  describe('authentication', () => {
    it.each([
      ['no header', undefined],
      ['a wrong secret', 'Bearer wrong-secret-wrong-secret-wrong-secret'],
      ['another scheme', `Basic ${SECRET}`],
      ['no scheme', SECRET],
    ])('answers 401 for %s and deletes nothing', async (_case, header) => {
      await createInquiry('SPAM', ago(400))
      const admin = await createAdmin(prisma)
      await createSessionRow(prisma, admin.id, { expiresAt: ago(10) })
      const app = build()

      const req = request(app).get(PATH)
      const res = await (header === undefined ? req : req.set('Authorization', header))

      expect(res.status).toBe(401)
      expect(res.headers['cache-control']).toBe('no-store')
      expect(await prisma.inquiry.count()).toBe(1)
      expect(await prisma.adminSession.count()).toBe(1)
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it('is closed to everyone when no secret is configured', async () => {
      await createInquiry('SPAM', ago(400))
      const service = createMaintenanceService({
        repository: createMaintenanceRepository(),
        audit: auditService,
        transaction: runInTransaction,
        retention: { spamDays: 30, closedDays: 365 },
        logger: { info: () => undefined },
        clock: () => NOW,
      })
      const app = createTestApp({
        internalRouter: createMaintenanceInternalRouter(
          createMaintenanceController(service),
          undefined,
        ),
      })

      const res = await request(app).get(PATH).set('Authorization', `Bearer ${SECRET}`)

      expect(res.status).toBe(401)
      expect(await prisma.inquiry.count()).toBe(1)
    })

    it('answers only to GET, and needs no Origin or cookie', async () => {
      const app = build()

      expect((await request(app).post(PATH).set('Authorization', `Bearer ${SECRET}`)).status).toBe(
        404,
      )
      expect((await call(app)).status).toBe(200)
    })
  })

  describe('retention', () => {
    it('deletes SPAM unchanged for more than 30 days and keeps newer ones, at the exact boundary too', async () => {
      await createInquiry('SPAM', ago(31))
      await createInquiry('SPAM', ago(30, 1000))
      const exactly = await createInquiry('SPAM', ago(30))
      const recent = await createInquiry('SPAM', ago(29))

      const res = await call(build())

      expect(res.body).toEqual({
        data: { expiredSessions: 0, expiredRateLimits: 0, spamInquiries: 2, closedInquiries: 0 },
      })
      expect(await remaining()).toEqual([exactly.id, recent.id])
    })

    it('deletes CLOSED unchanged for more than 365 days and keeps newer ones', async () => {
      await createInquiry('CLOSED', ago(366))
      const kept = await createInquiry('CLOSED', ago(364))
      const keptMiddle = await createInquiry('CLOSED', ago(100))

      const res = await call(build())

      expect(res.body).toEqual({
        data: { expiredSessions: 0, expiredRateLimits: 0, spamInquiries: 0, closedInquiries: 1 },
      })
      expect(await remaining()).toEqual([kept.id, keptMiddle.id].sort())
    })

    it('never deletes NEW, CONTACTED, or CONVERTED inquiries, however old', async () => {
      for (const status of ['NEW', 'CONTACTED', 'CONVERTED'] as const) {
        await createInquiry(status, ago(1500))
      }

      const res = await call(build())

      expect(res.body).toEqual({
        data: { expiredSessions: 0, expiredRateLimits: 0, spamInquiries: 0, closedInquiries: 0 },
      })
      expect(await prisma.inquiry.count()).toBe(3)
    })

    it('counts from the last change: a row an admin just closed or marked as spam stays', async () => {
      const old = await createInquiry('NEW', ago(500))
      await prisma.inquiry.update({ where: { id: old.id }, data: { status: 'CLOSED' } })
      const spamOld = await createInquiry('NEW', ago(500))
      await prisma.inquiry.update({ where: { id: spamOld.id }, data: { status: 'SPAM' } })

      // The update stamps the real current time, so this run uses the real clock too.
      const res = await call(build(undefined, () => new Date()))

      expect(res.body).toEqual({
        data: { expiredSessions: 0, expiredRateLimits: 0, spamInquiries: 0, closedInquiries: 0 },
      })
      expect(await prisma.inquiry.count()).toBe(2)
    })

    it('uses the retention configured for the service', async () => {
      await createInquiry('SPAM', ago(8))
      await createInquiry('CLOSED', ago(200))
      const kept = await createInquiry('CLOSED', ago(100))

      const res = await call(build({ spamDays: 7, closedDays: 180 }))

      expect(res.body).toEqual({
        data: { expiredSessions: 0, expiredRateLimits: 0, spamInquiries: 1, closedInquiries: 1 },
      })
      expect(await remaining()).toEqual([kept.id])
    })
  })

  describe('sessions', () => {
    it('deletes expired sessions and keeps valid ones', async () => {
      const admin = await createAdmin(prisma)
      await createSessionRow(prisma, admin.id, { expiresAt: ago(1) })
      await createSessionRow(prisma, admin.id, { expiresAt: ago(0, 1000) })
      const valid = await createSessionRow(prisma, admin.id, {
        expiresAt: new Date(NOW.getTime() + DAY),
      })

      const res = await call(build())

      expect(res.body).toEqual({
        data: { expiredSessions: 2, expiredRateLimits: 0, spamInquiries: 0, closedInquiries: 0 },
      })
      const left = await prisma.adminSession.findMany()
      expect(left.map((row) => row.id)).toEqual([valid.session.id])
      expect(await prisma.adminUser.count()).toBe(1)
    })
  })

  describe('result and audit', () => {
    it('answers the counts without cache headers, and writes one audit row without an author or personal data', async () => {
      const admin = await createAdmin(prisma)
      await createSessionRow(prisma, admin.id, { expiresAt: ago(2) })
      await createInquiry('SPAM', ago(60))
      await createInquiry('CLOSED', ago(400))
      await createInquiry('CLOSED', ago(500))

      const res = await call(build())

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe('no-store')
      expect(res.body).toEqual({
        data: { expiredSessions: 1, expiredRateLimits: 0, spamInquiries: 1, closedInquiries: 2 },
      })
      const logs = await prisma.auditLog.findMany()
      expect(logs).toHaveLength(1)
      expect(logs[0]).toMatchObject({
        adminUserId: null,
        action: 'DELETE',
        entityType: 'maintenance',
        metadata: {
          source: 'cron',
          expiredSessions: 1,
          expiredRateLimits: 0,
          spamInquiries: 1,
          closedInquiries: 2,
        },
      })
      expect(JSON.stringify(logs)).not.toContain('Pelanggan')
      expect(JSON.stringify(logs)).not.toContain('+62812')
    })

    it('is safe to run again: the second run deletes nothing and adds no audit row', async () => {
      await createInquiry('SPAM', ago(60))
      const app = build()

      await call(app)
      const second = await call(app)

      expect(second.body).toEqual({
        data: { expiredSessions: 0, expiredRateLimits: 0, spamInquiries: 0, closedInquiries: 0 },
      })
      expect(await prisma.auditLog.count()).toBe(1)
    })

    it('writes no audit row when there was nothing to delete', async () => {
      await createInquiry('SPAM', ago(1))

      await call(build())

      expect(await prisma.auditLog.count()).toBe(0)
      expect(await prisma.inquiry.count()).toBe(1)
    })
  })
})
