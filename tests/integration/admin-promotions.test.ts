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
import {
  createBusinessProfile,
  createMedia,
  createOutlet,
  createPromotion,
} from '../factories/index.js'

const IP = '203.0.113.7'
const MISSING = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'
const DAY = 24 * 60 * 60 * 1000

interface PromotionText {
  title: string
  description: string | null
  badgeText: string | null
}

interface PromotionBody {
  id: string
  slug: string
  translations: Record<string, PromotionText>
  startsAt: string
  endsAt: string
  isActive: boolean
  state: string
  sortOrder: number
  image: { url: string } | null
}

const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString()

describe.skipIf(!hasTestDatabase)('admin promotions API (Neon test branch)', () => {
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

  const TEXT_KEYS = ['title', 'description', 'badgeText', 'terms']

  /** A body whose title, description, badge, and terms go into the Indonesian translation. */
  const newPromotion = (extra: Record<string, unknown> = {}) => {
    const text = Object.fromEntries(
      Object.entries(extra).filter(([key]) => TEXT_KEYS.includes(key)),
    )
    const rest = Object.fromEntries(
      Object.entries(extra).filter(([key]) => !TEXT_KEYS.includes(key)),
    )
    return {
      translations: { id: { title: 'Diskon Akhir Tahun', ...text } },
      startsAt: iso(-1),
      endsAt: iso(10),
      ...rest,
    }
  }

  it('lets OWNER and EDITOR in, and answers 401 and 403 otherwise', async () => {
    for (const role of ['OWNER', 'EDITOR'] as const) {
      const { call } = await as(role)
      expect(
        (await call('post', '/promotions', newPromotion({ title: `Promo ${role}` }))).status,
        role,
      ).toBe(201)
      expect((await call('get', '/promotions')).status).toBe(200)
    }
    const { app, cookie } = await as()
    expect((await request(app).get('/api/v1/admin/promotions')).status).toBe(401)
    expect(
      (
        await request(app)
          .post('/api/v1/admin/promotions')
          .set('Cookie', cookie)
          .send(newPromotion())
      ).status,
    ).toBe(403)
    expect(await prisma.promotion.count()).toBe(2)
  })

  it('creates with a generated slug, last in the order, and stores offset times as UTC', async () => {
    await createPromotion(prisma, { sortOrder: 2 })
    const { call, admin } = await as()

    const res = await call('post', '/promotions', {
      translations: {
        id: {
          title: 'Diskon Akhir Tahun',
          badgeText: ' 20% ',
          description: 'Baris 1\r\nBaris 2',
        },
      },
      startsAt: '2030-12-01T00:00:00+07:00',
      endsAt: '2030-12-31T23:59:59+07:00',
    })

    expect(res.status).toBe(201)
    expect(bodyOf<PromotionBody>(res)).toMatchObject({
      translations: {
        id: { title: 'Diskon Akhir Tahun', badgeText: '20%', description: 'Baris 1\nBaris 2' },
      },
      slug: 'diskon-akhir-tahun',
      startsAt: '2030-11-30T17:00:00.000Z',
      endsAt: '2030-12-31T16:59:59.000Z',
      isActive: true,
      state: 'scheduled',
      sortOrder: 3,
    })
    expect(metaOf(res)).toBeUndefined()
    noSecrets(res.body)
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'CREATE' } })
    expect(log).toMatchObject({
      adminUserId: admin.id,
      entityType: 'promotion',
      ipHash: hashIp(IP),
    })
    expect(JSON.stringify(log)).not.toContain('20%')
  })

  it('suffixes duplicate slugs, answers 409 for a taken supplied slug, and stores an image', async () => {
    const image = await createMedia(prisma)
    const { call } = await as()

    const first = await call('post', '/promotions', newPromotion({ imageId: image.id }))
    const second = await call('post', '/promotions', newPromotion())
    const taken = await call('post', '/promotions', newPromotion({ slug: 'diskon-akhir-tahun' }))

    expect(bodyOf<PromotionBody>(first)).toMatchObject({ slug: 'diskon-akhir-tahun' })
    expect(bodyOf<PromotionBody>(first).image?.url).toBe(image.url)
    expect(bodyOf<PromotionBody>(second).slug).toBe('diskon-akhir-tahun-2')
    expect(taken.status).toBe(409)
  })

  it('answers 400 on imageId for a missing image', async () => {
    const { call } = await as()

    const res = await call('post', '/promotions', newPromotion({ imageId: MISSING }))

    expect(res.status).toBe(400)
    expect((res.body as { error: { details: { path: string }[] } }).error.details[0]?.path).toBe(
      'body.imageId',
    )
    expect(await prisma.promotion.count()).toBe(0)
  })

  it.each([
    ['an end before the start', { startsAt: iso(5), endsAt: iso(1) }],
    [
      'an end equal to the start',
      { startsAt: '2030-01-01T00:00:00Z', endsAt: '2030-01-01T00:00:00Z' },
    ],
    ['a date without an offset', { startsAt: '2030-01-01T00:00:00' }],
    ['a date without a time', { endsAt: '2030-12-31' }],
    ['a too short title', { title: 'Hi' }],
    ['no default language', { translations: { en: { title: 'Discount' } } }],
    ['a too long badge', { badgeText: 'x'.repeat(41) }],
    ['an invalid slug', { slug: 'Not A Slug' }],
  ])('rejects %s', async (_case, override) => {
    const { call } = await as()

    const body =
      'translations' in override ? { ...newPromotion(), ...override } : newPromotion(override)
    expect((await call('post', '/promotions', body)).status).toBe(400)
    expect(await prisma.promotion.count()).toBe(0)
    expect(await prisma.auditLog.count()).toBe(0)
  })

  it('warns when the promotion has already ended, but still saves it', async () => {
    const { call } = await as()

    const res = await call(
      'post',
      '/promotions',
      newPromotion({ startsAt: iso(-20), endsAt: iso(-10) }),
    )

    expect(res.status).toBe(201)
    expect(bodyOf<PromotionBody>(res).state).toBe('ended')
    expect(metaOf(res)?.warnings).toEqual([expect.objectContaining({ field: 'endsAt' })])
    expect(await prisma.promotion.count()).toBe(1)
  })

  it('lists with state, active, and search filters, and paginates', async () => {
    await createPromotion(prisma, { title: 'Berjalan', sortOrder: 1 })
    await createPromotion(prisma, {
      title: 'Terjadwal',
      sortOrder: 2,
      startsAt: new Date(Date.now() + 5 * DAY),
      endsAt: new Date(Date.now() + 9 * DAY),
    })
    await createPromotion(prisma, {
      title: 'Selesai',
      sortOrder: 3,
      startsAt: new Date(Date.now() - 9 * DAY),
      endsAt: new Date(Date.now() - 5 * DAY),
    })
    await createPromotion(prisma, { title: 'Nonaktif', sortOrder: 4, isActive: false })
    const { call } = await as()
    const titles = (res: { body: unknown }) =>
      bodyOf<PromotionBody[]>(res).map((item) => item.translations.id?.title)

    const all = await call('get', '/promotions')

    expect(titles(all)).toEqual(['Berjalan', 'Terjadwal', 'Selesai', 'Nonaktif'])
    expect(bodyOf<PromotionBody[]>(all).map((item) => item.state)).toEqual([
      'running',
      'scheduled',
      'ended',
      'inactive',
    ])
    expect(titles(await call('get', '/promotions?state=running'))).toEqual(['Berjalan'])
    expect(titles(await call('get', '/promotions?state=scheduled'))).toEqual(['Terjadwal'])
    expect(titles(await call('get', '/promotions?state=ended'))).toEqual(['Selesai'])
    expect(titles(await call('get', '/promotions?state=inactive'))).toEqual(['Nonaktif'])
    expect(titles(await call('get', '/promotions?isActive=false'))).toEqual(['Nonaktif'])
    expect(titles(await call('get', '/promotions?q=JADWAL'))).toEqual(['Terjadwal'])
    expect(titles(await call('get', '/promotions?pageSize=3&page=2'))).toEqual(['Nonaktif'])
    expect((await call('get', '/promotions?state=later')).status).toBe(400)
  })

  it('gets one promotion, answers 404 and 400', async () => {
    const promotion = await createPromotion(prisma)
    const { call } = await as()

    expect(bodyOf<PromotionBody>(await call('get', `/promotions/${promotion.id}`)).id).toBe(
      promotion.id,
    )
    expect((await call('get', `/promotions/${MISSING}`)).status).toBe(404)
    expect((await call('get', '/promotions/not-a-uuid')).status).toBe(400)
  })

  it('updates only the sent fields, clears optional ones, and audits field names', async () => {
    const promotion = await createPromotion(prisma, { title: 'Lama', slug: 'lama' })
    await prisma.promotionTranslation.updateMany({
      where: { promotionId: promotion.id, locale: 'id' },
      data: { badgeText: 'Hot' },
    })
    const { call } = await as()

    const res = await call('patch', `/promotions/${promotion.id}`, {
      translations: { id: { title: 'Baru', badgeText: null } },
    })

    expect(bodyOf<PromotionBody>(res)).toMatchObject({
      translations: { id: { title: 'Baru', badgeText: null } },
      slug: 'lama',
    })
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'UPDATE' } })
    expect(log.metadata).toEqual({ fields: [], locales: ['id'] })
    expect((await call('patch', `/promotions/${promotion.id}`, {})).status).toBe(400)
    expect((await call('patch', `/promotions/${MISSING}`, { isActive: false })).status).toBe(404)
  })

  it('checks a single date against the stored one, and warns when moved into the past', async () => {
    const promotion = await createPromotion(prisma, {
      startsAt: new Date(Date.now() - DAY),
      endsAt: new Date(Date.now() + 10 * DAY),
    })
    const { call } = await as()

    const endBeforeStart = await call('patch', `/promotions/${promotion.id}`, { endsAt: iso(-5) })
    const startAfterEnd = await call('patch', `/promotions/${promotion.id}`, { startsAt: iso(20) })
    const toPast = await call('patch', `/promotions/${promotion.id}`, {
      startsAt: iso(-20),
      endsAt: iso(-2),
    })

    expect(endBeforeStart.status).toBe(400)
    expect(
      (endBeforeStart.body as { error: { details: { path: string }[] } }).error.details[0]?.path,
    ).toBe('body.endsAt')
    expect(startAfterEnd.status).toBe(400)
    expect(toPast.status).toBe(200)
    expect(metaOf(toPast)?.warnings).toEqual([expect.objectContaining({ field: 'endsAt' })])
  })

  it("answers 409 for another promotion's slug and allows keeping its own", async () => {
    const first = await createPromotion(prisma, { slug: 'pertama' })
    await createPromotion(prisma, { slug: 'kedua' })
    const { call } = await as()

    expect((await call('patch', `/promotions/${first.id}`, { slug: 'kedua' })).status).toBe(409)
    expect(
      (await call('patch', `/promotions/${first.id}`, { slug: 'pertama', isActive: false })).status,
    ).toBe(200)
  })

  it('deletes with an audit row, and answers 404 afterwards', async () => {
    const promotion = await createPromotion(prisma)
    const { call, admin } = await as()

    expect((await call('delete', `/promotions/${promotion.id}`)).status).toBe(204)

    expect(await prisma.promotion.count()).toBe(0)
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'DELETE' } })
    expect(log).toMatchObject({ adminUserId: admin.id, entityId: promotion.id })
    expect((await call('delete', `/promotions/${promotion.id}`)).status).toBe(404)
  })

  it('reorders (204) and refuses unknown or duplicate ids without changing anything', async () => {
    const a = await createPromotion(prisma, { sortOrder: 1 })
    const b = await createPromotion(prisma, { sortOrder: 2 })
    const c = await createPromotion(prisma, { sortOrder: 3 })
    const { call } = await as()
    const order = async () =>
      (await prisma.promotion.findMany({ orderBy: { sortOrder: 'asc' } })).map((row) => row.id)

    expect((await call('patch', '/promotions/reorder', { ids: [c.id, a.id, b.id] })).status).toBe(
      204,
    )
    expect(await order()).toEqual([c.id, a.id, b.id])
    expect((await call('patch', '/promotions/reorder', { ids: [a.id, MISSING] })).status).toBe(400)
    expect((await call('patch', '/promotions/reorder', { ids: [a.id, a.id] })).status).toBe(400)
    expect(await order()).toEqual([c.id, a.id, b.id])
  })

  it('shows only running promotions publicly, in /promotions and /site, and follows admin edits', async () => {
    await createBusinessProfile(prisma)
    await createOutlet(prisma, { isPrimary: true })
    const { call, app } = await as()
    const running = bodyOf<PromotionBody>(
      await call('post', '/promotions', newPromotion({ title: 'Berjalan' })),
    )
    await call(
      'post',
      '/promotions',
      newPromotion({ title: 'Terjadwal', startsAt: iso(5), endsAt: iso(9) }),
    )
    await call(
      'post',
      '/promotions',
      newPromotion({ title: 'Selesai', startsAt: iso(-9), endsAt: iso(-5) }),
    )
    await call('post', '/promotions', newPromotion({ title: 'Nonaktif', isActive: false }))
    const titles = (res: { body: unknown }) =>
      bodyOf<{ title: string }[]>(res).map((item) => item.title)
    const siteTitles = async () =>
      bodyOf<{ promotions: { title: string }[] }>(
        await request(app).get('/api/v1/site'),
      ).promotions.map((item) => item.title)

    expect(titles(await request(app).get('/api/v1/promotions'))).toEqual(['Berjalan'])
    expect(await siteTitles()).toEqual(['Berjalan'])

    await call('patch', `/promotions/${running.id}`, { isActive: false })
    expect(titles(await request(app).get('/api/v1/promotions'))).toEqual([])
    expect(await siteTitles()).toEqual([])
  })

  describe('translations', () => {
    it('serves each language publicly and falls back for a missing one', async () => {
      const { call, app } = await as()
      await call('post', '/promotions', {
        translations: {
          id: { title: 'Diskon Besar', badgeText: '50%' },
          en: { title: 'Big Discount', badgeText: '50% off' },
        },
        startsAt: iso(-1),
        endsAt: iso(5),
      })
      await call('post', '/promotions', newPromotion({ title: 'Hanya Indonesia' }))

      const en = await request(app).get('/api/v1/promotions?lang=en')

      expect(bodyOf<{ title: string; badgeText: string | null; fallback: boolean }[]>(en)).toEqual([
        expect.objectContaining({ title: 'Big Discount', badgeText: '50% off', fallback: false }),
        expect.objectContaining({ title: 'Hanya Indonesia', fallback: true }),
      ])
    })

    it('removes one language but never the default one', async () => {
      const promotion = await createPromotion(prisma, {
        moreTexts: { en: { title: 'Discount' } },
      })
      const { call } = await as()

      expect((await call('delete', `/promotions/${promotion.id}/translations/en`)).status).toBe(204)
      expect((await call('delete', `/promotions/${promotion.id}/translations/id`)).status).toBe(400)
      expect((await call('delete', `/promotions/${promotion.id}/translations/en`)).status).toBe(404)
      expect(
        await prisma.promotionTranslation.count({ where: { promotionId: promotion.id } }),
      ).toBe(1)
    })
  })
})
