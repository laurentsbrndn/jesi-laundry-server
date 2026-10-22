import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { runInTransaction } from '../../src/core/db/transaction.js'
import { hashIp } from '../../src/core/security/hash.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createFaqsAdminRepository } from '../../src/modules/faqs/faqs.admin.repository.js'
import { createFaqsAdminService } from '../../src/modules/faqs/faqs.admin.service.js'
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
  translations: Record<string, { question: string; answer: string }>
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

  /** A body with the Indonesian text; `text` overrides its fields, `extra` the other body fields. */
  const newFaq = (text: object = {}, extra: object = {}) => ({
    translations: {
      id: {
        question: 'Apakah ada antar-jemput?',
        answer: 'Ya, gratis dalam radius 3 km.',
        ...text,
      },
    },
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
      translations: {
        id: { question: 'Apakah ada antar-jemput?', answer: 'Baris satu\nBaris dua' },
      },
      isPublished: true,
      sortOrder: 5,
    })
    noSecrets(res.body)
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'CREATE' } })
    expect(log).toMatchObject({ adminUserId: admin.id, entityType: 'faq', ipHash: hashIp(IP) })
    expect(log.metadata).toEqual({ fields: ['isPublished', 'translations'], locales: ['id'] })
    expect(JSON.stringify(log)).not.toContain('radius')
  })

  it.each([
    ['a too short question', { question: 'Apa?' }],
    ['a too long question', { question: 'x'.repeat(301) }],
    ['an empty answer', { answer: '  ' }],
    ['a too long answer', { answer: 'x'.repeat(5001) }],
    ['no default language', null],
  ])('rejects %s', async (_case, override) => {
    const { call } = await as()
    const body =
      override === null ? { translations: { en: newFaq().translations.id } } : newFaq(override)

    expect((await call('post', '/faqs', body)).status).toBe(400)
    expect(await prisma.faq.count()).toBe(0)
    expect(await prisma.auditLog.count()).toBe(0)
  })

  it('lists in order with filters and pagination', async () => {
    await createFaq(prisma, { question: 'Jam buka berapa?', sortOrder: 1 })
    await createFaq(prisma, { question: 'Ada layanan kilat?', sortOrder: 2, isPublished: false })
    await createFaq(prisma, { question: 'Bayar pakai apa?', sortOrder: 3 })
    const { call } = await as()
    const texts = (res: { body: unknown }) =>
      bodyOf<FaqBody[]>(res).map((faq) => faq.translations.id?.question)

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
      translations: { id: { question: 'Pertanyaan lama?' } },
      isPublished: false,
    })
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'UPDATE' } })
    expect(log.metadata).toEqual({ fields: ['isPublished'], locales: [] })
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
    await call('post', '/faqs', newFaq({ question: 'Draf pertanyaan?' }, { isPublished: false }))

    const listed = await request(app).get('/api/v1/faqs')
    const site = await request(app).get('/api/v1/site')

    const question = 'Apakah ada antar-jemput?'
    expect(bodyOf<{ question: string }[]>(listed).map((entry) => entry.question)).toEqual([
      question,
    ])
    expect(
      bodyOf<{ faqs: { question: string }[] }>(site).faqs.map((entry) => entry.question),
    ).toEqual([question])

    await call('patch', `/faqs/${faq.id}`, { isPublished: false })
    expect(bodyOf<unknown[]>(await request(app).get('/api/v1/faqs'))).toEqual([])
    expect(bodyOf<{ faqs: unknown[] }>(await request(app).get('/api/v1/site')).faqs).toEqual([])
  })

  describe('translations', () => {
    it('stores the default and another language in one request, and shows each publicly', async () => {
      const { call, app } = await as()
      const body = {
        translations: {
          id: { question: 'Buka hari Minggu?', answer: 'Ya.' },
          en: { question: 'Open on Sundays?', answer: 'Yes.' },
        },
      }

      const created = await call('post', '/faqs', body)

      expect(created.status).toBe(201)
      expect(bodyOf<FaqBody>(created).translations).toEqual(body.translations)
      const en = await request(app).get('/api/v1/faqs?lang=en')
      expect(bodyOf<{ question: string }[]>(en)[0]?.question).toBe('Open on Sundays?')
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'CREATE' } })
      expect(log.metadata).toMatchObject({ locales: ['id', 'en'] })
      expect(JSON.stringify(log)).not.toContain('Sundays')
    })

    it('adds a language later with PATCH, leaving the other languages as they are', async () => {
      const faq = await createFaq(prisma, { question: 'Pertanyaan lama?' })
      const { call } = await as()

      const res = await call('patch', `/faqs/${faq.id}`, {
        translations: { en: { question: 'Old question?', answer: 'Answer' } },
      })

      expect(res.status).toBe(200)
      expect(Object.keys(bodyOf<FaqBody>(res).translations).sort()).toEqual(['en', 'id'])
      expect(bodyOf<FaqBody>(res).translations.id?.question).toBe('Pertanyaan lama?')
      expect(await prisma.faqTranslation.count({ where: { faqId: faq.id } })).toBe(2)
    })

    it('updates an existing language and rewrites only what was sent', async () => {
      const faq = await createFaq(prisma, {
        question: 'Lama?',
        moreTexts: { en: { question: 'Old question?', answer: 'Old answer' } },
      })
      const { call } = await as()

      await call('patch', `/faqs/${faq.id}`, {
        translations: { en: { question: 'New question?', answer: 'New answer' } },
      })

      const rows = await prisma.faqTranslation.findMany({ where: { faqId: faq.id } })
      expect(rows.find((row) => row.locale === 'en')).toMatchObject({ question: 'New question?' })
      expect(rows.find((row) => row.locale === 'id')).toMatchObject({ question: 'Lama?' })
    })

    it('rejects an unsupported language and saves nothing, not even the other fields', async () => {
      const faq = await createFaq(prisma, { isPublished: true })
      const { call } = await as()

      const res = await call('patch', `/faqs/${faq.id}`, {
        isPublished: false,
        translations: {
          en: { question: 'Valid question?', answer: 'ok' },
          fr: { question: 'Question?', answer: 'oui' },
        },
      })

      expect(res.status).toBe(400)
      expect(JSON.stringify(res.body)).toContain('translations.fr')
      expect(await prisma.faq.findUniqueOrThrow({ where: { id: faq.id } })).toMatchObject({
        isPublished: true,
      })
      expect(await prisma.faqTranslation.count({ where: { faqId: faq.id } })).toBe(1)
    })

    it('writes atomically: a failing audit write leaves the FAQ and its translations untouched', async () => {
      const faq = await createFaq(prisma, { isPublished: true })
      const service = createFaqsAdminService({
        repository: createFaqsAdminRepository(prisma),
        audit: { record: () => Promise.reject(new Error('audit down')) },
        transaction: runInTransaction,
      })

      await expect(
        service.update({ id: (await createAdmin(prisma)).id, ipHash: hashIp(IP) }, faq.id, {
          isPublished: false,
          translations: { en: { question: 'Never saved?', answer: 'No' } },
        }),
      ).rejects.toThrowError('audit down')

      expect(await prisma.faq.findUniqueOrThrow({ where: { id: faq.id } })).toMatchObject({
        isPublished: true,
      })
      expect(await prisma.faqTranslation.count({ where: { faqId: faq.id } })).toBe(1)
    })

    it('deletes one language, but not the default one, and answers 404 for a missing one', async () => {
      const faq = await createFaq(prisma, {
        moreTexts: { en: { question: 'Open?', answer: 'Yes' } },
      })
      const { call } = await as()

      expect((await call('delete', `/faqs/${faq.id}/translations/en`)).status).toBe(204)
      expect(await prisma.faqTranslation.count({ where: { faqId: faq.id } })).toBe(1)
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'UPDATE' } })
      expect(log.metadata).toEqual({ fields: ['translations'], removedLocale: 'en' })
      const refused = await call('delete', `/faqs/${faq.id}/translations/id`)
      expect(refused.status).toBe(400)
      expect(await prisma.faqTranslation.count({ where: { faqId: faq.id } })).toBe(1)
      expect((await call('delete', `/faqs/${faq.id}/translations/en`)).status).toBe(404)
      expect((await call('delete', `/faqs/${MISSING}/translations/en`)).status).toBe(404)
      expect((await call('delete', `/faqs/${faq.id}/translations/fr`)).status).toBe(400)
    })

    it('removes the translations together with the FAQ', async () => {
      const faq = await createFaq(prisma, {
        moreTexts: { en: { question: 'Open?', answer: 'Yes' } },
      })
      const { call } = await as()

      await call('delete', `/faqs/${faq.id}`)

      expect(await prisma.faqTranslation.count()).toBe(0)
    })
  })
})
