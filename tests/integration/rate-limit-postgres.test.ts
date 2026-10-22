import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { runInTransaction } from '../../src/core/db/transaction.js'
import { createPostgresRateLimiter } from '../../src/core/rate-limit/postgres-rate-limiter.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { auditService } from '../../src/modules/audit/index.js'
import { createMaintenanceRepository } from '../../src/modules/maintenance/maintenance.repository.js'
import { createMaintenanceService } from '../../src/modules/maintenance/maintenance.service.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

const NOW = new Date('2030-06-01T00:00:30.000Z')

describe.skipIf(!hasTestDatabase)('Postgres rate limiter (Neon test branch)', () => {
  let prisma: PrismaClient
  const clock = { value: NOW.getTime() }

  beforeAll(() => {
    prisma = createTestPrisma()
  })
  beforeEach(async () => {
    await resetDatabase(prisma)
    clock.value = NOW.getTime()
  })
  afterAll(async () => {
    await prisma.$disconnect()
  })

  const build = (name = 'login', limit = 5, windowSeconds = 900) =>
    createPostgresRateLimiter({ db: prisma, name, limit, windowSeconds, now: () => clock.value })

  it('allows up to the limit, blocks after it, and reports the end of the window', async () => {
    const limiter = build()

    const results = []
    for (let i = 0; i < 6; i += 1) results.push(await limiter.limit('ip-a'))

    expect(results.map((r) => r.allowed)).toEqual([true, true, true, true, true, false])
    expect(results[4]?.remaining).toBe(0)
    expect(results[5]?.resetAt).toBe(Date.parse('2030-06-01T00:15:00.000Z'))
  })

  it('starts over when the window has passed', async () => {
    const limiter = build()
    for (let i = 0; i < 6; i += 1) await limiter.limit('ip-a')
    clock.value = Date.parse('2030-06-01T00:15:00.000Z')

    expect(await limiter.limit('ip-a')).toMatchObject({ allowed: true, remaining: 4 })
  })

  it('does not let different keys or limiter names affect each other', async () => {
    const login = build('login')
    const inquiries = build('inquiries')
    for (let i = 0; i < 6; i += 1) await login.limit('ip-a')

    expect((await login.limit('ip-b')).allowed).toBe(true)
    expect((await inquiries.limit('ip-a')).allowed).toBe(true)
    expect((await login.limit('ip-a')).allowed).toBe(false)
  })

  it('shares the count between limiter instances (as serverless instances do)', async () => {
    const first = build()
    const second = build()
    for (let i = 0; i < 3; i += 1) await first.limit('ip-a')
    for (let i = 0; i < 2; i += 1) await second.limit('ip-a')

    expect((await first.limit('ip-a')).allowed).toBe(false)
  })

  it('stays atomic under concurrent requests: exactly `limit` are allowed', async () => {
    const limiter = build('login', 5)

    const results = await Promise.all(Array.from({ length: 25 }, () => limiter.limit('ip-a')))

    expect(results.filter((r) => r.allowed)).toHaveLength(5)
    const row = await prisma.rateLimitCounter.findMany()
    expect(row).toHaveLength(1)
    expect(row[0]?.count).toBe(25)
  })

  describe('cron cleanup of rate-limit counters', () => {
    const service = (batchNow = NOW) =>
      createMaintenanceService({
        repository: createMaintenanceRepository(),
        audit: auditService,
        transaction: runInTransaction,
        retention: { spamDays: 30, closedDays: 365 },
        logger: { info: () => undefined },
        clock: () => batchNow,
      })

    it('deletes only counters whose window has ended', async () => {
      await prisma.rateLimitCounter.createMany({
        data: [
          { key: 'login:old:1', count: 5, expiresAt: new Date(NOW.getTime() - 1) },
          { key: 'login:old:2', count: 1, expiresAt: new Date(NOW.getTime() - 86_400_000) },
          { key: 'login:live:3', count: 2, expiresAt: new Date(NOW.getTime() + 1) },
        ],
      })

      const result = await service().cleanup()

      expect(result.expiredRateLimits).toBe(2)
      expect((await prisma.rateLimitCounter.findMany()).map((r) => r.key)).toEqual(['login:live:3'])
      expect(await prisma.auditLog.count()).toBe(0)
    })
  })
})
