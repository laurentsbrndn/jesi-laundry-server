import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TurnstileVerifier } from '../../src/core/bot/turnstile.js'
import type { BackgroundRunner } from '../../src/core/http/background.js'
import type { Mailer } from '../../src/core/mail/mailer.js'
import { createMemoryRateLimiter } from '../../src/core/rate-limit/memory-rate-limiter.js'
import type { RateLimiter } from '../../src/core/rate-limit/rate-limiter.js'
import { hashIp } from '../../src/core/security/hash.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createInquiriesRouter } from '../../src/modules/inquiries/index.js'
import { createCategory, createOutlet, createService } from '../factories/index.js'
import { createTestApp } from '../helpers/app.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

const IP = '203.0.113.7'
const VALID = {
  name: 'Sari Dewi',
  phone: '0812-3456-7890',
  message: 'Berapa harga cuci selimut?',
  turnstileToken: 'valid-token',
}

const allowAll: RateLimiter = {
  limit: () => Promise.resolve({ allowed: true, remaining: 100, resetAt: 0 }),
}

describe.skipIf(!hasTestDatabase)('POST /api/v1/inquiries (Neon test branch)', () => {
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

  /** A fresh app per call, so every test gets its own rate-limit counters and fakes. */
  function build(
    options: {
      limiter?: RateLimiter
      mailer?: Mailer | null
      turnstileValid?: (token: string) => boolean
    } = {},
  ) {
    const send = vi.fn().mockResolvedValue(undefined)
    const verify = vi.fn(({ token }: { token: string }) =>
      Promise.resolve((options.turnstileValid ?? ((value) => value === 'valid-token'))(token)),
    )
    const turnstile: TurnstileVerifier = { verify }
    const tasks: Promise<unknown>[] = []
    const background: BackgroundRunner = { run: (task) => tasks.push(task) }
    const mailer: Mailer | null = options.mailer === undefined ? { send } : options.mailer
    const app = createTestApp({
      inquiriesRouter: createInquiriesRouter({
        turnstile,
        mailer,
        background,
        limiter: options.limiter ?? allowAll,
      }),
    })
    return { app, send, verify, tasks, flush: () => Promise.all(tasks) }
  }

  const post = (app: ReturnType<typeof build>['app'], body: unknown, ip = IP) =>
    request(app)
      .post('/api/v1/inquiries')
      .set('X-Real-IP', ip)
      .send(body as object)

  const rowCount = () => prisma.inquiry.count()

  describe('a valid submission', () => {
    it('answers 201 with only the id, never cached', async () => {
      const { app } = build()

      const res = await post(app, VALID)

      expect(res.status).toBe(201)
      expect(res.headers['cache-control']).toBe('no-store')
      expect(res.body).toEqual({ data: { id: expect.any(String) as string } })
      expect(Object.keys((res.body as { data: object }).data)).toEqual(['id'])
    })

    it('stores a NEW inquiry with a normalized phone, hashed IP, and no raw IP', async () => {
      const { app } = build()

      const res = await request(app)
        .post('/api/v1/inquiries')
        .set('X-Real-IP', IP)
        .set('User-Agent', 'IntegrationTest/1.0')
        .send({ ...VALID, email: 'Sari@Example.com', type: 'PRICE_QUESTION' })
      const row = await prisma.inquiry.findUniqueOrThrow({
        where: { id: (res.body as { data: { id: string } }).data.id },
      })

      expect(row).toMatchObject({
        type: 'PRICE_QUESTION',
        name: 'Sari Dewi',
        phone: '+6281234567890',
        email: 'sari@example.com',
        message: 'Berapa harga cuci selimut?',
        status: 'NEW',
        userAgent: 'IntegrationTest/1.0',
        adminNote: null,
        handledById: null,
      })
      expect(row.ipHash).toMatch(/^[0-9a-f]{64}$/)
      expect(row.ipHash).toBe(hashIp(IP))
      expect(JSON.stringify(row)).not.toContain(IP)
    })

    it('resolves service and outlet slugs and stores the pickup request', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, { slug: 'cuci-setrika' })
      const outlet = await createOutlet(prisma, { slug: 'pusat' })
      const { app } = build()
      const pickup = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)

      const res = await post(app, {
        ...VALID,
        type: 'PICKUP_REQUEST',
        serviceSlug: 'cuci-setrika',
        outletSlug: 'pusat',
        pickupAddress: 'Jl. Mawar 5',
        preferredPickupAt: pickup.toISOString(),
      })
      const row = await prisma.inquiry.findUniqueOrThrow({
        where: { id: (res.body as { data: { id: string } }).data.id },
      })

      expect(res.status).toBe(201)
      expect(row).toMatchObject({
        type: 'PICKUP_REQUEST',
        serviceId: service.id,
        outletId: outlet.id,
        pickupAddress: 'Jl. Mawar 5',
      })
      expect(row.preferredPickupAt?.toISOString()).toBe(pickup.toISOString())
    })

    it('sends the owner notification after responding, then records notifiedAt', async () => {
      const { app, send, tasks, flush } = build()

      const res = await post(app, { ...VALID, email: 'sari@example.com' })
      const id = (res.body as { data: { id: string } }).data.id

      expect(tasks).toHaveLength(1)
      await flush()
      expect(send).toHaveBeenCalledOnce()
      expect(send.mock.calls[0]?.[0]).toMatchObject({
        subject: '[Jesi Laundry] Pertanyaan umum: Sari Dewi',
        replyTo: 'sari@example.com',
        idempotencyKey: `inquiry/${id}`,
      })
      const row = await prisma.inquiry.findUniqueOrThrow({ where: { id } })
      expect(row.notifiedAt).toBeInstanceOf(Date)
    })

    it('ignores server-controlled fields sent by the client', async () => {
      const { app, flush } = build()

      const res = await post(app, {
        ...VALID,
        status: 'CONVERTED',
        adminNote: 'diset klien',
        handledById: '0192f3a4-5b6c-7d8e-9f01-23456789abcd',
        notifiedAt: '2000-01-01T00:00:00.000Z',
        ipHash: 'f'.repeat(64),
        id: '0192f3a4-5b6c-7d8e-9f01-23456789abcd',
      })
      await flush()
      const row = await prisma.inquiry.findUniqueOrThrow({
        where: { id: (res.body as { data: { id: string } }).data.id },
      })

      expect(res.status).toBe(201)
      expect(row.id).not.toBe('0192f3a4-5b6c-7d8e-9f01-23456789abcd')
      expect(row).toMatchObject({ status: 'NEW', adminNote: null, handledById: null })
      // notifiedAt is set by the server after the email, never taken from the client.
      expect(row.notifiedAt?.getFullYear()).toBeGreaterThan(2000)
      expect(row.ipHash).toBe(hashIp(IP))
    })
  })

  describe('spam protection', () => {
    it('stores a honeypot hit as SPAM, answers 201, and neither verifies nor emails', async () => {
      const { app, verify, send, tasks } = build()

      const res = await post(app, { ...VALID, website: 'http://spam.example' })
      const row = await prisma.inquiry.findUniqueOrThrow({
        where: { id: (res.body as { data: { id: string } }).data.id },
      })

      expect(res.status).toBe(201)
      expect(row.status).toBe('SPAM')
      expect(verify).not.toHaveBeenCalled()
      expect(tasks).toHaveLength(0)
      expect(send).not.toHaveBeenCalled()
    })

    it('rejects a failed Turnstile check with BOT_CHECK_FAILED and stores nothing', async () => {
      const { app, send, tasks } = build()

      const res = await post(app, { ...VALID, turnstileToken: 'forged' })

      expect(res.status).toBe(400)
      expect(res.headers['cache-control']).toBe('no-store')
      expect(res.body).toMatchObject({ error: { code: 'BOT_CHECK_FAILED' } })
      expect(await rowCount()).toBe(0)
      expect(tasks).toHaveLength(0)
      expect(send).not.toHaveBeenCalled()
    })

    it('rejects a missing Turnstile token', async () => {
      const { app } = build()
      const withoutToken = { name: VALID.name, phone: VALID.phone, message: VALID.message }

      const res = await post(app, withoutToken)

      expect(res.status).toBe(400)
      expect(res.body).toMatchObject({ error: { code: 'BOT_CHECK_FAILED' } })
      expect(await rowCount()).toBe(0)
    })
  })

  describe('rate limit (5 per hour per IP, real in-memory limiter)', () => {
    const limited = () => createMemoryRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 })

    it('allows five submissions and answers 429 with Retry-After on the sixth', async () => {
      const { app } = build({ limiter: limited() })

      for (let i = 0; i < 5; i += 1) expect((await post(app, VALID)).status).toBe(201)
      const sixth = await post(app, VALID)

      expect(sixth.status).toBe(429)
      expect(Number(sixth.headers['retry-after'])).toBeGreaterThan(0)
      expect(sixth.headers['cache-control']).toBe('no-store')
      expect(sixth.body).toMatchObject({ error: { code: 'RATE_LIMITED' } })
      expect(await rowCount()).toBe(5)
    })

    it('counts rejected attempts too, and does not affect other IPs', async () => {
      const { app } = build({ limiter: limited() })

      for (let i = 0; i < 5; i += 1) expect((await post(app, { name: 'x' })).status).toBe(400)

      expect((await post(app, VALID)).status).toBe(429)
      expect((await post(app, VALID, '198.51.100.9')).status).toBe(201)
    })
  })

  describe('email problems never fail the request', () => {
    it('answers 201 and leaves notifiedAt empty when the mailer throws', async () => {
      const { app, send, flush } = build()
      send.mockRejectedValue(new Error('Resend is down'))

      const res = await post(app, VALID)
      await flush()
      const row = await prisma.inquiry.findUniqueOrThrow({
        where: { id: (res.body as { data: { id: string } }).data.id },
      })

      expect(res.status).toBe(201)
      expect(send).toHaveBeenCalledOnce()
      expect(row.notifiedAt).toBeNull()
    })

    it('answers 201 without any notification when mail is not configured', async () => {
      const { app, tasks } = build({ mailer: null })

      const res = await post(app, VALID)

      expect(res.status).toBe(201)
      expect(tasks).toHaveLength(0)
      expect(await rowCount()).toBe(1)
    })
  })

  describe('validation and request handling', () => {
    it('lists every invalid field with VALIDATION_ERROR and stores nothing', async () => {
      const { app } = build()

      const res = await post(app, {
        name: 'A',
        phone: '123',
        message: 'hi',
        email: 'bad',
      })

      expect(res.status).toBe(400)
      const { error } = res.body as { error: { code: string; details: { path: string }[] } }
      expect(error.code).toBe('VALIDATION_ERROR')
      expect(error.details.map((detail) => detail.path).sort()).toEqual([
        'body.email',
        'body.message',
        'body.name',
        'body.phone',
      ])
      expect(await rowCount()).toBe(0)
    })

    it('requires a pickup address for pickup requests', async () => {
      const { app } = build()

      const res = await post(app, { ...VALID, type: 'PICKUP_REQUEST' })

      expect(res.status).toBe(400)
      expect((res.body as { error: { details: { path: string }[] } }).error.details[0]?.path).toBe(
        'body.pickupAddress',
      )
      expect(await rowCount()).toBe(0)
    })

    it('rejects an unknown service slug without storing anything', async () => {
      const { app, verify } = build()

      const res = await post(app, { ...VALID, serviceSlug: 'tidak-ada' })

      expect(res.status).toBe(400)
      expect((res.body as { error: { details: { path: string }[] } }).error.details[0]?.path).toBe(
        'body.serviceSlug',
      )
      expect(verify).toHaveBeenCalled()
      expect(await rowCount()).toBe(0)
    })

    it('does not accept an inactive outlet or service', async () => {
      const category = await createCategory(prisma)
      await createService(prisma, category.id, { slug: 'mati', isActive: false })
      await createOutlet(prisma, { slug: 'tutup', isActive: false })
      const { app } = build()

      expect((await post(app, { ...VALID, serviceSlug: 'mati' })).status).toBe(400)
      expect((await post(app, { ...VALID, outletSlug: 'tutup' })).status).toBe(400)
      expect(await rowCount()).toBe(0)
    })

    it('rejects malformed JSON, a missing body, and an oversized body', async () => {
      const { app } = build()

      const malformed = await request(app)
        .post('/api/v1/inquiries')
        .set('Content-Type', 'application/json')
        .send('{"name":')
      const missing = await request(app).post('/api/v1/inquiries')
      const huge = await post(app, { ...VALID, message: 'x'.repeat(120 * 1024) })

      expect(malformed.status).toBe(400)
      expect(missing.status).toBe(400)
      expect(huge.status).toBe(413)
      expect(await rowCount()).toBe(0)
    })

    it('exposes POST only', async () => {
      const { app } = build()

      expect((await request(app).get('/api/v1/inquiries')).status).toBe(404)
    })

    it('answers the CORS preflight for an allowed origin', async () => {
      const { app } = build()

      const res = await request(app)
        .options('/api/v1/inquiries')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type')

      expect(res.status).toBe(204)
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173')
      expect(res.headers['access-control-allow-methods']).toContain('POST')
    })
  })
})
