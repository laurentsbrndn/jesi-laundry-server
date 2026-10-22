import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { hashIp } from '../../src/core/security/hash.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { collectKeys } from '../helpers/app.js'
import {
  ALLOWED_ORIGIN,
  SECRET_KEYS,
  createAdmin,
  createAdminTestApp,
  createSessionRow,
} from '../helpers/admin.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'
import { createBusinessProfile, createFaq, createOutlet } from '../factories/index.js'

const IP = '203.0.113.7'
const MISSING = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

interface FaqBody {
  id: string
  question: string
  answer: string
  isPublished: boolean
  sortOrder: number
}

describe.skipIf(!hasTestDatabase)('admin FAQs API (Neon test branch)', () => {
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
  const metaOf = (res: { body: unknown }) =>
    (res.body as { meta?: { warnings?: { field: string }[] } }).meta
  const noSecrets = (body: unknown) => {
    const keys = collectKeys(body)
    for (const key of SECRET_KEYS) expect(keys.has(key), key).toBe(false)
  }
  void metaOf

  const newFaq = (extra: object = {}) => ({
    question: 'Apakah ada antar-jemput?',
    answer: 'Ya, gratis dalam radius 3 km.',
    ...extra,
  })

  it('lets OWNER and EDITOR in, and answers 401 and 403 otherwise', async () => {
    for (const role of ['OWNER', 'EDITOR'] as const) {
      const { call } = await as(role)
      expect(
        (await call('post', '/faqs', newFaq({ question: `Pertanyaan ${role}?` }))).status,
        role,
      ).toBe(201)
      expect((await call('get', '/faqs')).status).toBe(200)
    }
    const { app, cookie } = await as()
    expect((await request(app).get('/api/v1/admin/faqs')).status).toBe(401)
    expect(
      (await request(app).post('/api/v1/admin/faqs').set('Cookie', cookie).send(newFaq())).status,
    ).toBe(403)
    expect(await prisma.faq.count()).toBe(2)
  })

  it('creates last in the order, keeps line breaks, and audits field names only', async () => {
    await createFaq(prisma, { sortOrder: 4 })
    const { call, admin } = await as()

    const res = await call('post', '/faqs', newFaq({ answer: 'Baris satu\r\nBaris dua' }))

    expect(res.status).toBe(201)
    expect(bodyOf<FaqBody>(res)).toMatchObject({
      question: 'Apakah ada antar-jemput?',
      answer: 'Baris satu\nBaris dua',
      isPublished: true,
      sortOrder: 5,
    })
    noSecrets(res.body)
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'CREATE' } })
    expect(log).toMatchObject({ adminUserId: admin.id, entityType: 'faq', ipHash: hashIp(IP) })
    expect(log.metadata).toEqual({ fields: ['question', 'answer', 'isPublished'] })
    expect(JSON.stringify(log)).not.toContain('radius')
  })

  it.each([
    ['a too short question', { question: 'Apa?' }],
    ['a too long question', { question: 'x'.repeat(301) }],
    ['an empty answer', { answer: '  ' }],
    ['a too long answer', { answer: 'x'.repeat(5001) }],
  ])('rejects %s', async (_case, override) => {
    const { call } = await as()

    expect((await call('post', '/faqs', newFaq(override))).status).toBe(400)
    expect(await prisma.faq.count()).toBe(0)
    expect(await prisma.auditLog.count()).toBe(0)
  })

  it('lists in order with filters and pagination', async () => {
    await createFaq(prisma, { question: 'Jam buka berapa?', sortOrder: 1 })
    await createFaq(prisma, { question: 'Ada layanan kilat?', sortOrder: 2, isPublished: false })
    await createFaq(prisma, { question: 'Bayar pakai apa?', sortOrder: 3 })
    const { call } = await as()
    const texts = (res: { body: unknown }) => bodyOf<FaqBody[]>(res).map((faq) => faq.question)

    const all = await call('get', '/faqs')
    const hidden = await call('get', '/faqs?isPublished=false')
    const search = await call('get', '/faqs?q=BAYAR')
    const paged = await call('get', '/faqs?pageSize=2&page=2')

    expect(texts(all)).toEqual(['Jam buka berapa?', 'Ada layanan kilat?', 'Bayar pakai apa?'])
    expect((all.body as { meta: unknown }).meta).toEqual({
      page: 1,
      pageSize: 20,
      total: 3,
      totalPages: 1,
    })
    expect(texts(hidden)).toEqual(['Ada layanan kilat?'])
    expect(texts(search)).toEqual(['Bayar pakai apa?'])
    expect(texts(paged)).toEqual(['Bayar pakai apa?'])
  })

  it('gets, updates only the sent fields, and answers 404 and 400', async () => {
    const faq = await createFaq(prisma, { question: 'Pertanyaan lama?' })
    const { call } = await as()

    const updated = await call('patch', `/faqs/${faq.id}`, { isPublished: false })

    expect(bodyOf<FaqBody>(await call('get', `/faqs/${faq.id}`)).id).toBe(faq.id)
    expect(bodyOf<FaqBody>(updated)).toMatchObject({
      question: 'Pertanyaan lama?',
      isPublished: false,
    })
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'UPDATE' } })
    expect(log.metadata).toEqual({ fields: ['isPublished'] })
    expect((await call('patch', `/faqs/${faq.id}`, {})).status).toBe(400)
    expect((await call('patch', `/faqs/${MISSING}`, { isPublished: true })).status).toBe(404)
    expect((await call('get', `/faqs/${MISSING}`)).status).toBe(404)
    expect((await call('get', '/faqs/not-a-uuid')).status).toBe(400)
  })

  it('deletes with an audit row, and answers 404 afterwards', async () => {
    const faq = await createFaq(prisma)
    const { call, admin } = await as()

    expect((await call('delete', `/faqs/${faq.id}`)).status).toBe(204)

    expect(await prisma.faq.count()).toBe(0)
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'DELETE' } })
    expect(log).toMatchObject({ adminUserId: admin.id, entityId: faq.id })
    expect((await call('delete', `/faqs/${faq.id}`)).status).toBe(404)
  })

  it('reorders (204) and refuses unknown or duplicate ids without changing anything', async () => {
    const a = await createFaq(prisma, { sortOrder: 1 })
    const b = await createFaq(prisma, { sortOrder: 2 })
    const c = await createFaq(prisma, { sortOrder: 3 })
    const { call } = await as()
    const order = async () =>
      (await prisma.faq.findMany({ orderBy: { sortOrder: 'asc' } })).map((row) => row.id)

    expect((await call('patch', '/faqs/reorder', { ids: [c.id, a.id, b.id] })).status).toBe(204)
    expect(await order()).toEqual([c.id, a.id, b.id])
    expect((await call('patch', '/faqs/reorder', { ids: [a.id, MISSING] })).status).toBe(400)
    expect((await call('patch', '/faqs/reorder', { ids: [a.id, a.id] })).status).toBe(400)
    expect(await order()).toEqual([c.id, a.id, b.id])
  })

  it('shows published FAQs publicly, in /faqs and /site, and hides unpublished ones', async () => {
    await createBusinessProfile(prisma)
    await createOutlet(prisma, { isPrimary: true })
    const { call, app } = await as()
    const faq = bodyOf<FaqBody>(await call('post', '/faqs', newFaq()))
    await call('post', '/faqs', newFaq({ question: 'Draf pertanyaan?', isPublished: false }))

    const listed = await request(app).get('/api/v1/faqs')
    const site = await request(app).get('/api/v1/site')

    expect(bodyOf<{ question: string }[]>(listed).map((entry) => entry.question)).toEqual([
      faq.question,
    ])
    expect(
      bodyOf<{ faqs: { question: string }[] }>(site).faqs.map((entry) => entry.question),
    ).toEqual([faq.question])

    await call('patch', `/faqs/${faq.id}`, { isPublished: false })
    expect(bodyOf<unknown[]>(await request(app).get('/api/v1/faqs'))).toEqual([])
    expect(bodyOf<{ faqs: unknown[] }>(await request(app).get('/api/v1/site')).faqs).toEqual([])
  })
})
