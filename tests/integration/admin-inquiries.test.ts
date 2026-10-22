import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { TurnstileVerifier } from '../../src/core/bot/turnstile.js'
import type { BackgroundRunner } from '../../src/core/http/background.js'
import { createMemoryRateLimiter } from '../../src/core/rate-limit/memory-rate-limiter.js'
import { hashIp } from '../../src/core/security/hash.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createAuthModule } from '../../src/modules/auth/index.js'
import { createInquiriesRouter } from '../../src/modules/inquiries/index.js'
import { collectKeys, createTestApp } from '../helpers/app.js'
import {
  ALLOWED_ORIGIN,
  SECRET_KEYS,
  createAdmin,
  createAdminTestApp,
  createSessionRow,
} from '../helpers/admin.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'
import { createCategory, createOutlet, createService } from '../factories/index.js'

const IP = '203.0.113.7'
const MISSING = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'
const DAY = 24 * 60 * 60 * 1000

interface InquiryBody {
  id: string
  type: string
  status: string
  name: string
  phone: string
  email: string | null
  message: string
  adminNote: string | null
  handledBy: { id: string; name: string } | null
  service: { id: string; name: string; slug: string } | null
  outlet: { id: string; name: string; slug: string } | null
  notifiedAt: string | null
  createdAt: string
}

describe.skipIf(!hasTestDatabase)('admin inquiries API (Neon test branch)', () => {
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

  async function as(role: 'OWNER' | 'EDITOR' = 'EDITOR') {
    const admin = await createAdmin(prisma, { role })
    const { cookie } = await createSessionRow(prisma, admin.id)
    const { app } = createAdminTestApp()
    const call = (
      method: 'get' | 'post' | 'patch' | 'put' | 'delete',
      path: string,
      body?: unknown,
    ) => {
      const req = request(app)
        [method](`/api/v1/admin${path}`)
        .set('Cookie', cookie)
        .set('X-Real-IP', IP)
      return method === 'get' ? req : req.set('Origin', ALLOWED_ORIGIN).send(body as object)
    }
    return { admin, app, cookie, call }
  }

  const bodyOf = <T>(res: { body: unknown }) => (res.body as { data: T }).data
  const noSecrets = (body: unknown) => {
    const keys = collectKeys(body)
    for (const key of SECRET_KEYS) expect(keys.has(key), key).toBe(false)
    expect(keys.has('userAgent')).toBe(false)
  }

  function createInquiry(
    overrides: Partial<{
      name: string
      phone: string
      email: string
      message: string
      type: 'GENERAL' | 'PICKUP_REQUEST' | 'PRICE_QUESTION' | 'COMPLAINT'
      status: 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED' | 'SPAM'
      serviceId: string
      outletId: string
      createdAt: Date
      adminNote: string
    }> = {},
  ) {
    counter += 1
    return prisma.inquiry.create({
      data: {
        name: overrides.name ?? `Pelanggan ${counter}`,
        phone: overrides.phone ?? '+6281200000000',
        message: overrides.message ?? `Pesan nomor ${counter}`,
        ipHash: hashIp('198.51.100.9'),
        userAgent: 'Secret-Browser/1.0',
        ...(overrides.email !== undefined && { email: overrides.email }),
        ...(overrides.type !== undefined && { type: overrides.type }),
        ...(overrides.status !== undefined && { status: overrides.status }),
        ...(overrides.serviceId !== undefined && { serviceId: overrides.serviceId }),
        ...(overrides.outletId !== undefined && { outletId: overrides.outletId }),
        ...(overrides.createdAt !== undefined && { createdAt: overrides.createdAt }),
        ...(overrides.adminNote !== undefined && { adminNote: overrides.adminNote }),
      },
    })
  }

  describe('access control', () => {
    it('lets OWNER and EDITOR list, read, and update; only OWNER deletes', async () => {
      const inquiry = await createInquiry()
      for (const role of ['OWNER', 'EDITOR'] as const) {
        const { call } = await as(role)
        expect((await call('get', '/inquiries')).status, role).toBe(200)
        expect((await call('get', `/inquiries/${inquiry.id}`)).status, role).toBe(200)
        expect(
          (await call('patch', `/inquiries/${inquiry.id}`, { adminNote: role })).status,
          role,
        ).toBe(200)
      }
      const editor = await as('EDITOR')
      const refused = await editor.call('delete', `/inquiries/${inquiry.id}`)
      const owner = await as('OWNER')
      const deleted = await owner.call('delete', `/inquiries/${inquiry.id}`)

      expect(refused.status).toBe(403)
      expect(deleted.status).toBe(204)
    })

    it('answers 401 without a session and 403 without an allowed Origin', async () => {
      const inquiry = await createInquiry()
      const { app, cookie } = await as('OWNER')

      const anonymous = await Promise.all([
        request(app).get('/api/v1/admin/inquiries'),
        request(app).get(`/api/v1/admin/inquiries/${inquiry.id}`),
        request(app)
          .patch(`/api/v1/admin/inquiries/${inquiry.id}`)
          .set('Origin', ALLOWED_ORIGIN)
          .send({ status: 'CLOSED' }),
        request(app).delete(`/api/v1/admin/inquiries/${inquiry.id}`).set('Origin', ALLOWED_ORIGIN),
      ])
      const patchNoOrigin = await request(app)
        .patch(`/api/v1/admin/inquiries/${inquiry.id}`)
        .set('Cookie', cookie)
        .send({ status: 'CLOSED' })
      const deleteNoOrigin = await request(app)
        .delete(`/api/v1/admin/inquiries/${inquiry.id}`)
        .set('Cookie', cookie)

      expect(anonymous.map((res) => res.status)).toEqual([401, 401, 401, 401])
      expect(patchNoOrigin.status).toBe(403)
      expect(deleteNoOrigin.status).toBe(403)
      const row = await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })
      expect(row.status).toBe('NEW')
    })
  })

  describe('listing', () => {
    it('lists newest first with pagination, never exposing the hashed IP or user agent', async () => {
      await createInquiry({ name: 'Lama', createdAt: new Date(Date.now() - 3 * DAY) })
      await createInquiry({ name: 'Tengah', createdAt: new Date(Date.now() - 2 * DAY) })
      await createInquiry({ name: 'Baru', createdAt: new Date(Date.now() - DAY) })
      const { call } = await as()
      const names = (res: { body: unknown }) => bodyOf<InquiryBody[]>(res).map((item) => item.name)

      const all = await call('get', '/inquiries')
      const paged = await call('get', '/inquiries?pageSize=2&page=2')

      expect(names(all)).toEqual(['Baru', 'Tengah', 'Lama'])
      expect((all.body as { meta: unknown }).meta).toEqual({
        page: 1,
        pageSize: 20,
        total: 3,
        totalPages: 1,
      })
      expect(names(paged)).toEqual(['Lama'])
      noSecrets(all.body)
      expect(JSON.stringify(all.body)).not.toContain('Secret-Browser')
    })

    it('filters by status, type, service, and outlet', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {
        name: 'Cuci Setrika',
        slug: 'cuci-setrika',
      })
      const outlet = await createOutlet(prisma, { name: 'Jesi Pusat', slug: 'pusat' })
      await createInquiry({ name: 'Baru', status: 'NEW' })
      await createInquiry({ name: 'Dihubungi', status: 'CONTACTED' })
      await createInquiry({ name: 'Keluhan', type: 'COMPLAINT' })
      await createInquiry({ name: 'Layanan', serviceId: service.id })
      await createInquiry({ name: 'Cabang', outletId: outlet.id })
      const { call } = await as()
      const names = async (query: string) =>
        bodyOf<InquiryBody[]>(await call('get', `/inquiries${query}`))
          .map((item) => item.name)
          .sort()

      expect(await names('?status=CONTACTED')).toEqual(['Dihubungi'])
      expect(await names('?type=COMPLAINT')).toEqual(['Keluhan'])
      expect(await names(`?serviceId=${service.id}`)).toEqual(['Layanan'])
      expect(await names(`?outletId=${outlet.id}`)).toEqual(['Cabang'])
      expect(await names('?status=CONTACTED&type=COMPLAINT')).toEqual([])
    })

    it('filters by date: plain dates are Asia/Jakarta days and "to" includes its whole day', async () => {
      await createInquiry({ name: 'Sebelum', createdAt: new Date('2030-03-31T16:59:59.000Z') })
      await createInquiry({ name: 'AwalHari', createdAt: new Date('2030-03-31T17:00:00.000Z') })
      await createInquiry({ name: 'AkhirHari', createdAt: new Date('2030-04-01T16:59:59.000Z') })
      await createInquiry({ name: 'Sesudah', createdAt: new Date('2030-04-01T17:00:00.000Z') })
      const { call } = await as()
      const names = async (query: string) =>
        bodyOf<InquiryBody[]>(await call('get', `/inquiries${query}`))
          .map((item) => item.name)
          .sort()

      expect(await names('?from=2030-04-01&to=2030-04-01')).toEqual(['AkhirHari', 'AwalHari'])
      expect(await names('?from=2030-04-01')).toEqual(['AkhirHari', 'AwalHari', 'Sesudah'])
      expect(await names('?to=2030-03-31')).toEqual(['Sebelum'])
      expect(
        await names(
          `?from=${encodeURIComponent('2030-04-01T00:00:00+07:00')}&to=${encodeURIComponent('2030-04-01T23:59:59+07:00')}`,
        ),
      ).toEqual(['AkhirHari', 'AwalHari'])
      expect((await call('get', '/inquiries?from=2030-05-01&to=2030-04-01')).status).toBe(400)
      expect((await call('get', '/inquiries?from=bukan-tanggal')).status).toBe(400)
    })

    it('searches name, email, and message ignoring letter case', async () => {
      await createInquiry({ name: 'Sari Dewi', message: 'Harga cuci selimut?' })
      await createInquiry({ name: 'Budi', email: 'budi@contoh.id', message: 'Antar jemput' })
      const { call } = await as()
      const names = async (q: string) =>
        bodyOf<InquiryBody[]>(await call('get', `/inquiries?q=${encodeURIComponent(q)}`)).map(
          (item) => item.name,
        )

      expect(await names('SARI')).toEqual(['Sari Dewi'])
      expect(await names('selimut')).toEqual(['Sari Dewi'])
      expect(await names('BUDI@CONTOH')).toEqual(['Budi'])
      expect(await names('tidak ada')).toEqual([])
    })

    it('finds a phone number typed in local, international, spaced, or partial form', async () => {
      await createInquiry({ name: 'Satu', phone: '+6281234567890' })
      await createInquiry({ name: 'Dua', phone: '+6285700001111' })
      const { call } = await as()
      const names = async (q: string) =>
        bodyOf<InquiryBody[]>(await call('get', `/inquiries?q=${encodeURIComponent(q)}`)).map(
          (item) => item.name,
        )

      expect(await names('081234567890')).toEqual(['Satu'])
      expect(await names('0812-3456-7890')).toEqual(['Satu'])
      expect(await names('+62 812 3456 7890')).toEqual(['Satu'])
      expect(await names('+6281234567890')).toEqual(['Satu'])
      expect(await names('6281234567890')).toEqual(['Satu'])
      expect(await names('0857')).toEqual(['Dua'])
      expect(await names('+62857')).toEqual(['Dua'])
      expect(await names('0899')).toEqual([])
    })

    it('rejects invalid filters', async () => {
      const { call } = await as()

      for (const query of [
        'status=DONE',
        'type=OTHER',
        'serviceId=x',
        'outletId=x',
        'page=0',
        'pageSize=1000',
      ]) {
        expect((await call('get', `/inquiries?${query}`)).status, query).toBe(400)
      }
    })
  })

  describe('detail', () => {
    it('returns the inquiry with its service, outlet, and handler, and 404 or 400 otherwise', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {
        name: 'Cuci Setrika',
        slug: 'cuci-setrika',
      })
      const outlet = await createOutlet(prisma, { name: 'Jesi Pusat', slug: 'pusat' })
      const inquiry = await createInquiry({
        serviceId: service.id,
        outletId: outlet.id,
        email: 'sari@contoh.id',
      })
      const { call } = await as()

      const res = await call('get', `/inquiries/${inquiry.id}`)

      expect(bodyOf<InquiryBody>(res)).toMatchObject({
        id: inquiry.id,
        status: 'NEW',
        email: 'sari@contoh.id',
        handledBy: null,
        service: { id: service.id, name: 'Cuci Setrika', slug: 'cuci-setrika' },
        outlet: { id: outlet.id, name: 'Jesi Pusat', slug: 'pusat' },
      })
      noSecrets(res.body)
      expect((await call('get', `/inquiries/${MISSING}`)).status).toBe(404)
      expect((await call('get', '/inquiries/not-a-uuid')).status).toBe(400)
    })

    it('does not change anything when an inquiry is read', async () => {
      const inquiry = await createInquiry()
      const before = await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })
      const { call } = await as()

      await call('get', `/inquiries/${inquiry.id}`)
      await call('get', '/inquiries')

      const after = await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })
      expect(after).toEqual(before)
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it('shows the service and outlet as null after they are deleted', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id)
      const outlet = await createOutlet(prisma)
      const inquiry = await createInquiry({ serviceId: service.id, outletId: outlet.id })
      await prisma.service.delete({ where: { id: service.id } })
      await prisma.outlet.delete({ where: { id: outlet.id } })
      const { call } = await as()

      const res = await call('get', `/inquiries/${inquiry.id}`)

      expect(bodyOf<InquiryBody>(res)).toMatchObject({ service: null, outlet: null })
    })
  })

  describe('update', () => {
    it('changes the status and makes the admin the handler, with an audit row of field names', async () => {
      const inquiry = await createInquiry({ name: 'Rahasia Nama', message: 'Pesan rahasia' })
      const { call, admin } = await as()

      const res = await call('patch', `/inquiries/${inquiry.id}`, { status: 'CONTACTED' })

      expect(res.status).toBe(200)
      expect(bodyOf<InquiryBody>(res)).toMatchObject({
        status: 'CONTACTED',
        handledBy: { id: admin.id, name: admin.name },
      })
      noSecrets(res.body)
      const log = await prisma.auditLog.findFirstOrThrow({ where: { entityType: 'inquiry' } })
      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'UPDATE',
        entityId: inquiry.id,
        ipHash: hashIp(IP),
        metadata: { fields: ['status'], statusFrom: 'NEW', statusTo: 'CONTACTED' },
      })
      expect(JSON.stringify(log)).not.toContain('Rahasia')
      const row = await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })
      expect(row).toMatchObject({
        name: 'Rahasia Nama',
        message: 'Pesan rahasia',
        handledById: admin.id,
      })
    })

    it('stores and clears the note, auditing only the field name', async () => {
      const inquiry = await createInquiry()
      const { call } = await as()

      const set = await call('patch', `/inquiries/${inquiry.id}`, {
        adminNote: '  Minta dihubungi   sore ',
      })
      const cleared = await call('patch', `/inquiries/${inquiry.id}`, { adminNote: null })

      expect(bodyOf<InquiryBody>(set).adminNote).toBe('Minta dihubungi sore')
      expect(bodyOf<InquiryBody>(cleared).adminNote).toBeNull()
      const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'asc' } })
      expect(logs.map((log) => log.metadata)).toEqual([
        { fields: ['adminNote'] },
        { fields: ['adminNote'] },
      ])
      expect(JSON.stringify(logs)).not.toContain('sore')
    })

    it('makes the last admin who changed something the handler, and moves any status to any other', async () => {
      const inquiry = await createInquiry()
      const first = await as('EDITOR')
      const second = await as('OWNER')

      await first.call('patch', `/inquiries/${inquiry.id}`, { status: 'CLOSED' })
      const back = await second.call('patch', `/inquiries/${inquiry.id}`, { status: 'NEW' })
      const spam = await second.call('patch', `/inquiries/${inquiry.id}`, { status: 'SPAM' })

      expect(bodyOf<InquiryBody>(back)).toMatchObject({
        status: 'NEW',
        handledBy: { id: second.admin.id },
      })
      expect(bodyOf<InquiryBody>(spam).status).toBe('SPAM')
    })

    it('writes nothing when nothing changes: same handler, no audit row', async () => {
      const inquiry = await createInquiry({ status: 'CONTACTED', adminNote: 'Catatan' })
      const { call } = await as()

      const res = await call('patch', `/inquiries/${inquiry.id}`, {
        status: 'CONTACTED',
        adminNote: 'Catatan',
      })

      expect(res.status).toBe(200)
      expect(bodyOf<InquiryBody>(res).handledBy).toBeNull()
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it.each([
      ['an empty body', {}],
      ['an unknown status', { status: 'DONE' }],
      ['a too long note', { adminNote: 'x'.repeat(1001) }],
      ['only visitor fields', { name: 'Budi', phone: '+6281', message: 'Ubah' }],
    ])('rejects %s and changes nothing', async (_case, body) => {
      const inquiry = await createInquiry()
      const { call } = await as()

      expect((await call('patch', `/inquiries/${inquiry.id}`, body)).status).toBe(400)

      const row = await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })
      expect(row).toMatchObject({ status: 'NEW', adminNote: null, handledById: null })
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it('ignores visitor fields sent along with a valid change', async () => {
      const inquiry = await createInquiry({ name: 'Asli', message: 'Pesan asli' })
      const { call } = await as()

      await call('patch', `/inquiries/${inquiry.id}`, {
        status: 'CLOSED',
        name: 'Diubah',
        message: 'Diubah',
        phone: '+6281',
      })

      const row = await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })
      expect(row).toMatchObject({ name: 'Asli', message: 'Pesan asli', status: 'CLOSED' })
    })

    it('answers 404 for a missing inquiry and 400 for a malformed id', async () => {
      const { call } = await as()

      expect((await call('patch', `/inquiries/${MISSING}`, { status: 'CLOSED' })).status).toBe(404)
      expect((await call('patch', '/inquiries/not-a-uuid', { status: 'CLOSED' })).status).toBe(400)
    })
  })

  describe('delete', () => {
    it('deletes for good with an audit row that holds no personal data', async () => {
      const inquiry = await createInquiry({
        name: 'Budi Hapus',
        phone: '+6281299998888',
        email: 'budi@hapus.id',
        status: 'SPAM',
      })
      const { call, admin } = await as('OWNER')

      const res = await call('delete', `/inquiries/${inquiry.id}`)

      expect(res.status).toBe(204)
      expect(await prisma.inquiry.findUnique({ where: { id: inquiry.id } })).toBeNull()
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'DELETE' } })
      expect(log).toMatchObject({
        adminUserId: admin.id,
        entityType: 'inquiry',
        entityId: inquiry.id,
        ipHash: hashIp(IP),
        metadata: { status: 'SPAM' },
      })
      const text = JSON.stringify(log)
      for (const secret of ['Budi Hapus', '+6281299998888', 'budi@hapus.id']) {
        expect(text).not.toContain(secret)
      }
      expect((await call('get', `/inquiries/${inquiry.id}`)).status).toBe(404)
    })

    it('answers 404 for a missing inquiry, writing no audit row', async () => {
      const { call } = await as('OWNER')

      expect((await call('delete', `/inquiries/${MISSING}`)).status).toBe(404)
      expect((await call('delete', '/inquiries/not-a-uuid')).status).toBe(400)
      expect(await prisma.auditLog.count()).toBe(0)
    })
  })

  it('shows an inquiry sent through the public form, and admin changes do not touch the public API', async () => {
    const verify = () => Promise.resolve(true)
    const turnstile: TurnstileVerifier = { verify }
    const background: BackgroundRunner = { run: () => undefined }
    const auth = createAuthModule({
      loginLimiter: createMemoryRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 }),
      passwordLimiter: createMemoryRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 }),
    })
    const app = createTestApp({
      auth,
      inquiriesRouter: createInquiriesRouter({
        turnstile,
        mailer: null,
        background,
        limiter: { limit: () => Promise.resolve({ allowed: true, remaining: 100, resetAt: 0 }) },
      }),
    })
    const admin = await createAdmin(prisma, { role: 'EDITOR' })
    const { cookie } = await createSessionRow(prisma, admin.id)

    const sent = await request(app)
      .post('/api/v1/inquiries')
      .set('Origin', ALLOWED_ORIGIN)
      .set('X-Real-IP', '198.51.100.20')
      .send({
        name: 'Sari Dewi',
        phone: '0812-3456-7890',
        message: 'Berapa harga cuci selimut?',
        turnstileToken: 'x',
      })
    const listed = await request(app).get('/api/v1/admin/inquiries').set('Cookie', cookie)
    const id = bodyOf<InquiryBody[]>(listed)[0]?.id ?? ''
    const patched = await request(app)
      .patch(`/api/v1/admin/inquiries/${id}`)
      .set('Cookie', cookie)
      .set('Origin', ALLOWED_ORIGIN)
      .send({ status: 'CONVERTED' })
    const again = await request(app)
      .post('/api/v1/inquiries')
      .set('Origin', ALLOWED_ORIGIN)
      .set('X-Real-IP', '198.51.100.21')
      .send({
        name: 'Budi',
        phone: '0857-0000-1111',
        message: 'Antar jemput bisa?',
        turnstileToken: 'x',
      })

    expect(sent.status).toBe(201)
    expect(bodyOf<InquiryBody[]>(listed)).toHaveLength(1)
    expect(bodyOf<InquiryBody[]>(listed)[0]).toMatchObject({
      id: bodyOf<{ id: string }>(sent).id,
      status: 'NEW',
      name: 'Sari Dewi',
      phone: '+6281234567890',
    })
    noSecrets(listed.body)
    expect(patched.status).toBe(200)
    expect(again.status).toBe(201)
    expect(bodyOf<{ id: string }>(again)).toEqual({ id: expect.any(String) as string })
    expect(await prisma.inquiry.count()).toBe(2)
  })
})
