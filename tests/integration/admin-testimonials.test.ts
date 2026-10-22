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
  createCategory,
  createMedia,
  createOutlet,
  createService,
  createTestimonial,
} from '../factories/index.js'

const IP = '203.0.113.7'
const MISSING = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

interface TestimonialBody {
  id: string
  customerName: string
  translations: Record<string, { customerLabel: string | null; content: string }>
  rating: number
  status: string
  isFeatured: boolean
  sortOrder: number
  serviceId: string | null
  avatar: { url: string } | null
  service: { name: string; slug: string } | null
}

describe.skipIf(!hasTestDatabase)('admin testimonials API (Neon test branch)', () => {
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

  const TEXT_KEYS = ['content', 'customerLabel']

  /** A body whose content and label go into the Indonesian translation. */
  const newTestimonial = (extra: Record<string, unknown> = {}) => {
    const entries = Object.entries(extra)
    return {
      customerName: 'Sari Dewi',
      rating: 5,
      translations: {
        id: {
          content: 'Bersih dan wangi, antar tepat waktu.',
          ...Object.fromEntries(entries.filter(([key]) => TEXT_KEYS.includes(key))),
        },
      },
      ...Object.fromEntries(entries.filter(([key]) => !TEXT_KEYS.includes(key))),
    }
  }

  it('lets OWNER and EDITOR in, and answers 401 and 403 otherwise', async () => {
    for (const role of ['OWNER', 'EDITOR'] as const) {
      const { call } = await as(role)
      expect((await call('post', '/testimonials', newTestimonial())).status, role).toBe(201)
      expect((await call('get', '/testimonials')).status).toBe(200)
    }
    const { app, cookie } = await as()
    expect((await request(app).get('/api/v1/admin/testimonials')).status).toBe(401)
    expect(
      (
        await request(app)
          .post('/api/v1/admin/testimonials')
          .set('Cookie', cookie)
          .send(newTestimonial())
      ).status,
    ).toBe(403)
    expect(await prisma.testimonial.count()).toBe(2)
  })

  it('creates APPROVED by default, last in the order, and audits field names only', async () => {
    await createTestimonial(prisma, { sortOrder: 6 })
    const { call, admin } = await as()

    const res = await call(
      'post',
      '/testimonials',
      newTestimonial({ customerLabel: 'Pelanggan setia', isFeatured: true }),
    )

    expect(res.status).toBe(201)
    expect(bodyOf<TestimonialBody>(res)).toMatchObject({
      customerName: 'Sari Dewi',
      translations: { id: { customerLabel: 'Pelanggan setia' } },
      rating: 5,
      status: 'APPROVED',
      isFeatured: true,
      sortOrder: 7,
      service: null,
      avatar: null,
    })
    noSecrets(res.body)
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'CREATE' } })
    expect(log).toMatchObject({
      adminUserId: admin.id,
      entityType: 'testimonial',
      ipHash: hashIp(IP),
    })
    expect(JSON.stringify(log)).not.toContain('wangi')
  })

  it('accepts another initial status, a service, and an avatar', async () => {
    const category = await createCategory(prisma)
    const service = await createService(prisma, category.id, {
      name: 'Cuci Setrika',
      slug: 'cuci-setrika',
    })
    const avatar = await createMedia(prisma)
    const { call } = await as()

    const res = await call(
      'post',
      '/testimonials',
      newTestimonial({ status: 'PENDING', serviceId: service.id, avatarId: avatar.id }),
    )

    expect(bodyOf<TestimonialBody>(res)).toMatchObject({ status: 'PENDING', serviceId: service.id })
    expect(bodyOf<TestimonialBody>(res).service).toMatchObject({ slug: 'cuci-setrika' })
    expect(bodyOf<TestimonialBody>(res).avatar?.url).toBe(avatar.url)
  })

  it('answers 400 on the field for a missing service or avatar, creating nothing', async () => {
    const { call } = await as()

    const badService = await call('post', '/testimonials', newTestimonial({ serviceId: MISSING }))
    const badAvatar = await call('post', '/testimonials', newTestimonial({ avatarId: MISSING }))

    for (const [res, path] of [
      [badService, 'body.serviceId'],
      [badAvatar, 'body.avatarId'],
    ] as const) {
      expect(res.status).toBe(400)
      expect((res.body as { error: { details: { path: string }[] } }).error.details[0]?.path).toBe(
        path,
      )
    }
    expect(await prisma.testimonial.count()).toBe(0)
  })

  it.each([
    ['rating 0', { rating: 0 }],
    ['rating 6', { rating: 6 }],
    ['rating 4.5', { rating: 4.5 }],
    ['a one-letter name', { customerName: 'S' }],
    ['empty content', { content: ' ' }],
    ['too long content', { content: 'x'.repeat(1001) }],
    ['no default language', { translations: { en: { content: 'Clean' } } }],
    ['an unknown status', { status: 'DONE' }],
  ])('rejects %s', async (_case, override) => {
    const { call } = await as()

    const body =
      'translations' in override ? { ...newTestimonial(), ...override } : newTestimonial(override)
    expect((await call('post', '/testimonials', body)).status).toBe(400)
    expect(await prisma.testimonial.count()).toBe(0)
    expect(await prisma.auditLog.count()).toBe(0)
  })

  it('lists in order with filters and pagination', async () => {
    const category = await createCategory(prisma)
    const service = await createService(prisma, category.id)
    await createTestimonial(prisma, {
      customerName: 'Andi',
      sortOrder: 1,
      status: 'APPROVED',
      isFeatured: true,
    })
    await createTestimonial(prisma, {
      customerName: 'Budi',
      sortOrder: 2,
      status: 'PENDING',
      serviceId: service.id,
    })
    await createTestimonial(prisma, { customerName: 'Citra', sortOrder: 3, status: 'REJECTED' })
    const { call } = await as()
    const names = (res: { body: unknown }) =>
      bodyOf<TestimonialBody[]>(res).map((item) => item.customerName)

    expect(names(await call('get', '/testimonials'))).toEqual(['Andi', 'Budi', 'Citra'])
    expect(names(await call('get', '/testimonials?status=PENDING'))).toEqual(['Budi'])
    expect(names(await call('get', '/testimonials?isFeatured=true'))).toEqual(['Andi'])
    expect(names(await call('get', `/testimonials?serviceId=${service.id}`))).toEqual(['Budi'])
    expect(names(await call('get', '/testimonials?q=CIT'))).toEqual(['Citra'])
    expect(names(await call('get', '/testimonials?pageSize=2&page=2'))).toEqual(['Citra'])
    expect((await call('get', '/testimonials?status=x')).status).toBe(400)
  })

  it('updates the content fields and clears optional ones, but not through the status', async () => {
    const testimonial = await createTestimonial(prisma, { customerName: 'Lama', status: 'PENDING' })
    const { call } = await as()

    const updated = await call('patch', `/testimonials/${testimonial.id}`, {
      customerName: 'Baru',
      translations: { id: { content: 'Isi baru', customerLabel: null } },
      rating: 3,
    })
    const sneaky = await call('patch', `/testimonials/${testimonial.id}`, { status: 'APPROVED' })

    expect(bodyOf<TestimonialBody>(updated)).toMatchObject({
      customerName: 'Baru',
      translations: { id: { content: 'Isi baru', customerLabel: null } },
      rating: 3,
      status: 'PENDING',
    })
    expect(sneaky.status).toBe(400)
    expect(
      (await prisma.testimonial.findUniqueOrThrow({ where: { id: testimonial.id } })).status,
    ).toBe('PENDING')
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'UPDATE' } })
    expect(log.metadata).toEqual({
      fields: ['customerName', 'rating'],
      locales: ['id'],
    })
    expect((await call('patch', `/testimonials/${MISSING}`, { rating: 3 })).status).toBe(404)
    expect(
      (await call('patch', `/testimonials/${testimonial.id}`, { serviceId: MISSING })).status,
    ).toBe(400)
  })

  it('changes the status between any two values, audits it, and skips a no-op', async () => {
    const testimonial = await createTestimonial(prisma, { status: 'PENDING' })
    const { call, admin } = await as()

    const approved = await call('patch', `/testimonials/${testimonial.id}/status`, {
      status: 'APPROVED',
    })
    const rejected = await call('patch', `/testimonials/${testimonial.id}/status`, {
      status: 'REJECTED',
    })
    const same = await call('patch', `/testimonials/${testimonial.id}/status`, {
      status: 'REJECTED',
    })
    const back = await call('patch', `/testimonials/${testimonial.id}/status`, {
      status: 'PENDING',
    })

    expect(bodyOf<TestimonialBody>(approved).status).toBe('APPROVED')
    expect(bodyOf<TestimonialBody>(rejected).status).toBe('REJECTED')
    expect(same.status).toBe(200)
    expect(bodyOf<TestimonialBody>(back).status).toBe('PENDING')
    const logs = await prisma.auditLog.findMany({ where: { entityType: 'testimonial' } })
    expect(logs).toHaveLength(3)
    expect(logs.every((log) => log.adminUserId === admin.id)).toBe(true)
    expect(logs.every((log) => JSON.stringify(log.metadata) === '{"fields":["status"]}')).toBe(true)
    expect(
      (await call('patch', `/testimonials/${testimonial.id}/status`, { status: 'approved' }))
        .status,
    ).toBe(400)
    expect(
      (await call('patch', `/testimonials/${MISSING}/status`, { status: 'APPROVED' })).status,
    ).toBe(404)
  })

  it('deletes with an audit row, and answers 404 afterwards', async () => {
    const testimonial = await createTestimonial(prisma)
    const { call, admin } = await as()

    expect((await call('delete', `/testimonials/${testimonial.id}`)).status).toBe(204)

    expect(await prisma.testimonial.count()).toBe(0)
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'DELETE' } })
    expect(log).toMatchObject({ adminUserId: admin.id, entityId: testimonial.id })
    expect((await call('delete', `/testimonials/${testimonial.id}`)).status).toBe(404)
  })

  it('reorders (204) and refuses unknown or duplicate ids without changing anything', async () => {
    const a = await createTestimonial(prisma, { sortOrder: 1 })
    const b = await createTestimonial(prisma, { sortOrder: 2 })
    const c = await createTestimonial(prisma, { sortOrder: 3 })
    const { call } = await as()
    const order = async () =>
      (await prisma.testimonial.findMany({ orderBy: { sortOrder: 'asc' } })).map((row) => row.id)

    expect((await call('patch', '/testimonials/reorder', { ids: [c.id, a.id, b.id] })).status).toBe(
      204,
    )
    expect(await order()).toEqual([c.id, a.id, b.id])
    expect((await call('patch', '/testimonials/reorder', { ids: [a.id, MISSING] })).status).toBe(
      400,
    )
    expect((await call('patch', '/testimonials/reorder', { ids: [a.id, a.id] })).status).toBe(400)
    expect(await order()).toEqual([c.id, a.id, b.id])
  })

  it('shows only APPROVED testimonials publicly, in /testimonials and /site, and follows status changes', async () => {
    await createBusinessProfile(prisma)
    await createOutlet(prisma, { isPrimary: true })
    const { call, app } = await as()
    const approved = bodyOf<TestimonialBody>(
      await call(
        'post',
        '/testimonials',
        newTestimonial({ customerName: 'Disetujui', isFeatured: true }),
      ),
    )
    await call(
      'post',
      '/testimonials',
      newTestimonial({ customerName: 'Menunggu', status: 'PENDING', isFeatured: true }),
    )
    await call(
      'post',
      '/testimonials',
      newTestimonial({ customerName: 'Ditolak', status: 'REJECTED', isFeatured: true }),
    )
    const names = (res: { body: unknown }) =>
      bodyOf<{ customerName: string }[]>(res).map((item) => item.customerName)

    expect(names(await request(app).get('/api/v1/testimonials'))).toEqual(['Disetujui'])
    expect(
      bodyOf<{ featuredTestimonials: { customerName: string }[] }>(
        await request(app).get('/api/v1/site'),
      ).featuredTestimonials.map((item) => item.customerName),
    ).toEqual(['Disetujui'])

    await call('patch', `/testimonials/${approved.id}/status`, { status: 'REJECTED' })
    expect(names(await request(app).get('/api/v1/testimonials'))).toEqual([])
  })

  it('shows the reviewed service only while that service is active', async () => {
    const category = await createCategory(prisma)
    const service = await createService(prisma, category.id, {
      name: 'Cuci Setrika',
      slug: 'cuci-setrika',
    })
    const { call, app } = await as()
    await call('post', '/testimonials', newTestimonial({ serviceId: service.id }))

    const before = bodyOf<{ service: { slug: string } | null }[]>(
      await request(app).get('/api/v1/testimonials'),
    )
    await call('patch', `/services/${service.id}`, { isActive: false })
    const after = bodyOf<{ service: { slug: string } | null }[]>(
      await request(app).get('/api/v1/testimonials'),
    )

    expect(before[0]?.service).toEqual({ name: 'Cuci Setrika', slug: 'cuci-setrika' })
    expect(after[0]?.service).toBeNull()
  })

  describe('translations', () => {
    it('serves each language publicly, with the reviewed service named in that language', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {
        name: 'Cuci Setrika',
        slug: 'cuci-setrika',
        moreTexts: { en: { name: 'Wash and Iron', summary: 'S' } },
      })
      const { call, app } = await as()
      await call('post', '/testimonials', {
        customerName: 'Sari',
        rating: 5,
        serviceId: service.id,
        translations: {
          id: { content: 'Bagus sekali' },
          en: { content: 'Excellent', customerLabel: 'Loyal customer' },
        },
      })

      const en = await request(app).get('/api/v1/testimonials?lang=en')

      expect(bodyOf<Record<string, unknown>[]>(en)[0]).toMatchObject({
        content: 'Excellent',
        customerLabel: 'Loyal customer',
        service: { name: 'Wash and Iron', slug: 'cuci-setrika' },
        fallback: false,
      })
    })

    it('removes one language but never the default one', async () => {
      const testimonial = await createTestimonial(prisma, {
        moreTexts: { en: { content: 'Excellent' } },
      })
      const { call } = await as()

      expect((await call('delete', `/testimonials/${testimonial.id}/translations/en`)).status).toBe(
        204,
      )
      expect((await call('delete', `/testimonials/${testimonial.id}/translations/id`)).status).toBe(
        400,
      )
      expect((await call('delete', `/testimonials/${testimonial.id}/translations/en`)).status).toBe(
        404,
      )
    })
  })
})
