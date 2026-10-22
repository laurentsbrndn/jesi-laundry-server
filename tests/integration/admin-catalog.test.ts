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
import { inIndonesian } from '../helpers/translations.js'
import {
  createCategory,
  createMedia,
  createOutlet,
  createService,
  createTestimonial,
} from '../factories/index.js'

const IP = '203.0.113.7'
const MISSING = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

interface CategoryBody {
  id: string
  translations: Record<string, { name: string; description: string | null }>
  slug: string
  isActive: boolean
  sortOrder: number
  serviceCount: number
}
interface ServiceBody {
  id: string
  categoryId: string
  translations: Record<string, { name: string; summary: string; description: string | null }>
  slug: string
  isActive: boolean
  isFeatured: boolean
  sortOrder: number
  activePriceCount: number
  image: { url: string } | null
  prices?: PriceBody[]
}
interface PriceBody {
  id: string
  translations: Record<string, { label: string; note: string | null }>
  unit: string
  price: number
  isActive: boolean
  sortOrder: number
  minQuantity: number | null
  turnaroundHours: number | null
}

/** Tests write `{ name, summary }`; the API takes the texts in `translations.id`. */
function textsInIndonesian(path: string, body: unknown): unknown {
  if (/\/prices$|^\/service-prices\//.test(path)) return inIndonesian(body, ['label', 'note'])
  if (path.startsWith('/service-categories')) return inIndonesian(body, ['name', 'description'])
  if (path.startsWith('/services')) return inIndonesian(body, ['name', 'summary', 'description'])
  return body
}

describe.skipIf(!hasTestDatabase)('admin catalog API (Neon test branch)', () => {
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
      return method === 'get'
        ? req
        : req.set('Origin', ALLOWED_ORIGIN).send(textsInIndonesian(path, body) as object)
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
  const newService = (categoryId: string, extra: object = {}) => ({
    categoryId,
    name: 'Bed Cover',
    summary: 'Cuci bed cover',
    ...extra,
  })
  const newPrice = (extra: object = {}) => ({
    label: 'Reguler',
    unit: 'ITEM',
    price: 25000,
    ...extra,
  })

  describe('access control', () => {
    it('lets OWNER and EDITOR use every endpoint', async () => {
      for (const role of ['OWNER', 'EDITOR'] as const) {
        const { call } = await as(role)
        const created = await call('post', '/service-categories', { name: `Kat ${role}` })
        expect(created.status, role).toBe(201)
        expect((await call('get', '/service-categories')).status).toBe(200)
        expect((await call('get', '/services')).status).toBe(200)
      }
    })

    it('answers 401 without a session and 403 without an allowed Origin', async () => {
      const category = await createCategory(prisma)
      const { app, cookie } = await as()

      const anonymous = await Promise.all([
        request(app).get('/api/v1/admin/service-categories'),
        request(app).get('/api/v1/admin/services'),
        request(app).get(`/api/v1/admin/services/${MISSING}/prices`),
      ])
      const noOrigin = await request(app)
        .post('/api/v1/admin/services')
        .set('Cookie', cookie)
        .send(newService(category.id))

      expect(anonymous.map((res) => res.status)).toEqual([401, 401, 401])
      expect(noOrigin.status).toBe(403)
      expect(await prisma.service.count()).toBe(0)
    })
  })

  describe('categories', () => {
    it('creates with a generated slug, appends to the order, suffixes duplicates, and audits', async () => {
      const { call, admin } = await as()

      const first = await call('post', '/service-categories', { name: 'Sepatu & Tas' })
      const second = await call('post', '/service-categories', { name: 'Sepatu & Tas' })

      expect(first.status).toBe(201)
      expect(bodyOf<CategoryBody>(first)).toMatchObject({
        translations: { id: { name: 'Sepatu & Tas' } },
        slug: 'sepatu-tas',
        isActive: true,
        sortOrder: 1,
        serviceCount: 0,
      })
      expect(bodyOf<CategoryBody>(second)).toMatchObject({ slug: 'sepatu-tas-2', sortOrder: 2 })
      noSecrets(first.body)
      const [log] = await prisma.auditLog.findMany({ orderBy: { createdAt: 'asc' } })
      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'CREATE',
        entityType: 'service_category',
        entityId: bodyOf<CategoryBody>(first).id,
        ipHash: hashIp(IP),
      })
    })

    it('answers 409 for a taken supplied slug, and 400 for invalid input', async () => {
      await createCategory(prisma, { slug: 'kiloan' })
      const { call } = await as()

      expect(
        (await call('post', '/service-categories', { name: 'Lain', slug: 'kiloan' })).status,
      ).toBe(409)
      expect((await call('post', '/service-categories', { name: 'A' })).status).toBe(400)
      expect((await call('post', '/service-categories', { name: '!!' })).status).toBe(400)
      expect(
        (await call('post', '/service-categories', { name: 'Ok', slug: 'Bad Slug' })).status,
      ).toBe(400)
      expect(await prisma.serviceCategory.count()).toBe(1)
    })

    it('lists in order with filters and pagination, and shows the service count', async () => {
      const kiloan = await createCategory(prisma, { name: 'Kiloan', slug: 'kiloan', sortOrder: 1 })
      await createCategory(prisma, { name: 'Satuan', slug: 'satuan', sortOrder: 2 })
      await createCategory(prisma, { name: 'Tutup', slug: 'tutup', sortOrder: 3, isActive: false })
      await createService(prisma, kiloan.id)
      const { call } = await as()
      const names = (res: { body: unknown }) =>
        bodyOf<CategoryBody[]>(res).map((c) => c.translations.id?.name)

      const all = await call('get', '/service-categories')
      const inactive = await call('get', '/service-categories?isActive=false')
      const search = await call('get', '/service-categories?q=SATU')
      const paged = await call('get', '/service-categories?pageSize=2&page=2')

      expect(names(all)).toEqual(['Kiloan', 'Satuan', 'Tutup'])
      expect(bodyOf<CategoryBody[]>(all)[0]?.serviceCount).toBe(1)
      expect((all.body as { meta: unknown }).meta).toEqual({
        page: 1,
        pageSize: 20,
        total: 3,
        totalPages: 1,
      })
      expect(names(inactive)).toEqual(['Tutup'])
      expect(names(search)).toEqual(['Satuan'])
      expect(names(paged)).toEqual(['Tutup'])
    })

    it('gets, updates (field names audited), and answers 404/409/400 correctly', async () => {
      const kiloan = await createCategory(prisma, { slug: 'kiloan' })
      await createCategory(prisma, { slug: 'satuan' })
      const { call, admin } = await as()

      const got = await call('get', `/service-categories/${kiloan.id}`)
      const updated = await call('patch', `/service-categories/${kiloan.id}`, {
        name: 'Kiloan',
        description: 'Per kilogram',
      })
      const cleared = await call('patch', `/service-categories/${kiloan.id}`, {
        name: 'Kiloan',
        description: null,
      })

      expect(bodyOf<CategoryBody>(got).id).toBe(kiloan.id)
      expect(bodyOf<CategoryBody>(updated).translations.id?.description).toBe('Per kilogram')
      expect(bodyOf<CategoryBody>(cleared).translations.id?.description).toBeNull()
      expect(
        (await call('patch', `/service-categories/${kiloan.id}`, { slug: 'satuan' })).status,
      ).toBe(409)
      expect(
        (
          await call('patch', `/service-categories/${kiloan.id}`, {
            slug: 'kiloan',
            name: 'Kiloan Baru',
          })
        ).status,
      ).toBe(200)
      expect((await call('patch', `/service-categories/${kiloan.id}`, {})).status).toBe(400)
      expect(
        (await call('patch', `/service-categories/${MISSING}`, { isActive: false })).status,
      ).toBe(404)
      expect((await call('get', `/service-categories/${MISSING}`)).status).toBe(404)
      expect((await call('get', '/service-categories/not-a-uuid')).status).toBe(400)
      const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'asc' } })
      expect(logs[0]).toMatchObject({
        adminUserId: admin.id,
        action: 'UPDATE',
        metadata: { fields: [], locales: ['id'] },
      })
      expect(JSON.stringify(logs)).not.toContain('Per kilogram')
    })

    it('refuses to delete a category with services (409 lists them) and deletes an empty one', async () => {
      const full = await createCategory(prisma)
      const empty = await createCategory(prisma)
      const service = await createService(prisma, full.id, { name: 'Cuci Setrika' })
      const { call } = await as()

      const refused = await call('delete', `/service-categories/${full.id}`)
      const deleted = await call('delete', `/service-categories/${empty.id}`)

      expect(refused.status).toBe(409)
      expect((refused.body as { error: { details: unknown } }).error.details).toEqual([
        { type: 'service', id: service.id, name: 'Cuci Setrika' },
      ])
      expect(deleted.status).toBe(204)
      expect(await prisma.serviceCategory.findUnique({ where: { id: full.id } })).not.toBeNull()
      expect(await prisma.serviceCategory.findUnique({ where: { id: empty.id } })).toBeNull()
      expect((await call('delete', `/service-categories/${MISSING}`)).status).toBe(404)
    })

    it('reorders (204), and refuses unknown or duplicate ids without changing anything', async () => {
      const a = await createCategory(prisma, { slug: 'a', sortOrder: 1 })
      const b = await createCategory(prisma, { slug: 'b', sortOrder: 2 })
      const c = await createCategory(prisma, { slug: 'c', sortOrder: 3 })
      const { call } = await as()
      const order = async () =>
        (await prisma.serviceCategory.findMany({ orderBy: { sortOrder: 'asc' } })).map((r) => r.id)

      expect(
        (await call('patch', '/service-categories/reorder', { ids: [c.id, a.id, b.id] })).status,
      ).toBe(204)
      expect(await order()).toEqual([c.id, a.id, b.id])
      expect(
        (await call('patch', '/service-categories/reorder', { ids: [a.id, MISSING] })).status,
      ).toBe(400)
      expect(
        (await call('patch', '/service-categories/reorder', { ids: [a.id, a.id] })).status,
      ).toBe(400)
      expect(await order()).toEqual([c.id, a.id, b.id])
    })
  })

  describe('services', () => {
    it('creates a service with a generated slug, last in its category, and audits it', async () => {
      const category = await createCategory(prisma)
      await createService(prisma, category.id, { sortOrder: 4 })
      const photo = await createMedia(prisma)
      const { call, admin } = await as()

      const res = await call(
        'post',
        '/services',
        newService(category.id, { imageId: photo.id, isFeatured: true }),
      )

      expect(res.status).toBe(201)
      expect(bodyOf<ServiceBody>(res)).toMatchObject({
        categoryId: category.id,
        translations: { id: { name: 'Bed Cover', summary: 'Cuci bed cover' } },
        slug: 'bed-cover',
        isActive: true,
        isFeatured: true,
        sortOrder: 5,
        activePriceCount: 0,
      })
      expect(bodyOf<ServiceBody>(res).image?.url).toBe(photo.url)
      noSecrets(res.body)
      const log = await prisma.auditLog.findFirstOrThrow({ where: { entityType: 'service' } })
      expect(log).toMatchObject({ adminUserId: admin.id, action: 'CREATE', ipHash: hashIp(IP) })
      expect(JSON.stringify(log)).not.toContain('Cuci bed cover')
    })

    it('suffixes duplicate slugs, and answers 409 for a taken supplied slug', async () => {
      const category = await createCategory(prisma)
      const { call } = await as()

      const first = await call('post', '/services', newService(category.id))
      const second = await call('post', '/services', newService(category.id))
      const taken = await call('post', '/services', newService(category.id, { slug: 'bed-cover' }))

      expect(bodyOf<ServiceBody>(first).slug).toBe('bed-cover')
      expect(bodyOf<ServiceBody>(second).slug).toBe('bed-cover-2')
      expect(taken.status).toBe(409)
    })

    it('warns when an active service has no active price, and not otherwise', async () => {
      const category = await createCategory(prisma)
      const { call } = await as()

      const active = await call('post', '/services', newService(category.id))
      const inactive = await call('post', '/services', newService(category.id, { isActive: false }))
      const serviceId = bodyOf<ServiceBody>(active).id
      const price = await call('post', `/services/${serviceId}/prices`, newPrice())
      const patched = await call('patch', `/services/${serviceId}`, { summary: 'Ringkasan baru' })

      expect(metaOf(active)?.warnings).toEqual([expect.objectContaining({ field: 'prices' })])
      expect(metaOf(inactive)).toBeUndefined()
      expect(metaOf(price)).toBeUndefined()
      expect(metaOf(patched)).toBeUndefined()
    })

    it('answers 400 on the field for a missing category or image, creating nothing', async () => {
      const category = await createCategory(prisma)
      const { call } = await as()

      const badCategory = await call('post', '/services', newService(MISSING))
      const badImage = await call(
        'post',
        '/services',
        newService(category.id, { imageId: MISSING }),
      )

      for (const [res, path] of [
        [badCategory, 'body.categoryId'],
        [badImage, 'body.imageId'],
      ] as const) {
        expect(res.status).toBe(400)
        expect(
          (res.body as { error: { details: { path: string }[] } }).error.details[0]?.path,
        ).toBe(path)
      }
      expect(await prisma.service.count()).toBe(0)
    })

    it.each([
      ['a missing summary', { summary: undefined }],
      ['an empty name', { name: ' ' }],
      ['an http image id', { imageId: 'abc' }],
      ['a too long summary', { summary: 'x'.repeat(201) }],
    ])('rejects %s', async (_case, override) => {
      const category = await createCategory(prisma)
      const { call } = await as()

      const res = await call('post', '/services', { ...newService(category.id), ...override })

      expect(res.status).toBe(400)
      expect(await prisma.service.count()).toBe(0)
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it('lists with filters (category, active, featured, search) and pagination', async () => {
      const kiloan = await createCategory(prisma, { slug: 'kiloan', sortOrder: 1 })
      const satuan = await createCategory(prisma, { slug: 'satuan', sortOrder: 2 })
      await createService(prisma, kiloan.id, {
        name: 'Cuci Kering',
        slug: 'cuci-kering',
        sortOrder: 1,
        isFeatured: true,
      })
      await createService(prisma, kiloan.id, {
        name: 'Setrika',
        slug: 'setrika',
        sortOrder: 2,
        isActive: false,
      })
      await createService(
        prisma,
        satuan.id,
        { name: 'Bed Cover', slug: 'bed-cover', sortOrder: 1 },
        [],
      )
      const { call } = await as()
      const names = (res: { body: unknown }) =>
        bodyOf<ServiceBody[]>(res).map((s) => s.translations.id?.name)

      const all = await call('get', '/services')
      const byCategory = await call('get', `/services?categoryId=${satuan.id}`)
      const inactive = await call('get', '/services?isActive=false')
      const featured = await call('get', '/services?isFeatured=true')
      const search = await call('get', '/services?q=BED')
      const paged = await call('get', '/services?pageSize=2&page=2')

      expect(names(all)).toEqual(['Cuci Kering', 'Setrika', 'Bed Cover'])
      expect(bodyOf<ServiceBody[]>(all).map((s) => s.activePriceCount)).toEqual([1, 1, 0])
      expect(names(byCategory)).toEqual(['Bed Cover'])
      expect(names(inactive)).toEqual(['Setrika'])
      expect(names(featured)).toEqual(['Cuci Kering'])
      expect(names(search)).toEqual(['Bed Cover'])
      expect(names(paged)).toEqual(['Bed Cover'])
      expect((all.body as { meta: { total: number } }).meta.total).toBe(3)
    })

    it('returns the detail with all prices (inactive too), 404, and 400', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {}, [
        { label: 'Reguler', price: 6000 },
        { label: 'Lama', price: 5000, isActive: false },
      ])
      const { call } = await as()

      const res = await call('get', `/services/${service.id}`)

      expect(
        bodyOf<ServiceBody>(res).prices?.map((p) => [p.translations.id?.label, p.isActive]),
      ).toEqual([
        ['Reguler', true],
        ['Lama', false],
      ])
      expect(bodyOf<ServiceBody>(res).activePriceCount).toBe(1)
      expect((await call('get', `/services/${MISSING}`)).status).toBe(404)
      expect((await call('get', '/services/not-a-uuid')).status).toBe(400)
    })

    it('updates only the sent fields and clears optional ones with null', async () => {
      const photo = await createMedia(prisma)
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {
        name: 'Lama',
        slug: 'lama',
        description: 'Teks',
        imageId: photo.id,
      })
      const { call } = await as()

      const res = await call('patch', `/services/${service.id}`, {
        name: 'Lama',
        summary: 'Ringkasan layanan',
        description: null,
        imageId: null,
        isFeatured: true,
      })

      expect(bodyOf<ServiceBody>(res)).toMatchObject({
        translations: { id: { name: 'Lama', description: null } },
        slug: 'lama',
        isFeatured: true,
        image: null,
      })
      const row = await prisma.service.findUniqueOrThrow({ where: { id: service.id } })
      expect(row).toMatchObject({ imageId: null })
      const log = await prisma.auditLog.findFirstOrThrow({
        where: { entityType: 'service', action: 'UPDATE' },
      })
      expect(log.metadata).toEqual({ fields: ['imageId', 'isFeatured'], locales: ['id'] })
    })

    it("answers 409 for another service's slug and allows keeping its own", async () => {
      const category = await createCategory(prisma)
      const first = await createService(prisma, category.id, { slug: 'pertama' })
      await createService(prisma, category.id, { slug: 'kedua' })
      const { call } = await as()

      expect((await call('patch', `/services/${first.id}`, { slug: 'kedua' })).status).toBe(409)
      expect(
        (await call('patch', `/services/${first.id}`, { slug: 'pertama', isActive: false })).status,
      ).toBe(200)
      expect((await call('patch', `/services/${MISSING}`, { isActive: false })).status).toBe(404)
    })

    it('moves a service to another category, last in its order, and refuses a missing category', async () => {
      const kiloan = await createCategory(prisma, { slug: 'kiloan' })
      const satuan = await createCategory(prisma, { slug: 'satuan' })
      const service = await createService(prisma, kiloan.id, { sortOrder: 1 })
      await createService(prisma, satuan.id, { sortOrder: 6 })
      const { call } = await as()

      const moved = await call('patch', `/services/${service.id}`, { categoryId: satuan.id })
      const refused = await call('patch', `/services/${service.id}`, { categoryId: MISSING })

      expect(bodyOf<ServiceBody>(moved)).toMatchObject({ categoryId: satuan.id, sortOrder: 7 })
      expect(refused.status).toBe(400)
      expect(
        (await prisma.service.findUniqueOrThrow({ where: { id: service.id } })).categoryId,
      ).toBe(satuan.id)
    })

    it('deletes a service with its prices, keeping testimonials and inquiries', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id)
      const testimonial = await createTestimonial(prisma, { serviceId: service.id })
      const inquiry = await prisma.inquiry.create({
        data: {
          name: 'Sari',
          phone: '+6281234567890',
          message: 'Halo, tanya',
          serviceId: service.id,
        },
      })
      const { call, admin } = await as()

      const res = await call('delete', `/services/${service.id}`)

      expect(res.status).toBe(204)
      expect(await prisma.service.findUnique({ where: { id: service.id } })).toBeNull()
      expect(await prisma.servicePrice.count({ where: { serviceId: service.id } })).toBe(0)
      expect(
        (await prisma.testimonial.findUniqueOrThrow({ where: { id: testimonial.id } })).serviceId,
      ).toBeNull()
      expect(
        (await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })).serviceId,
      ).toBeNull()
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'DELETE' } })
      expect(log).toMatchObject({
        adminUserId: admin.id,
        entityType: 'service',
        entityId: service.id,
      })
      expect((await call('delete', `/services/${service.id}`)).status).toBe(404)
    })

    it('reorders within one category and refuses a service of another category', async () => {
      const kiloan = await createCategory(prisma, { slug: 'kiloan' })
      const satuan = await createCategory(prisma, { slug: 'satuan' })
      const a = await createService(prisma, kiloan.id, { sortOrder: 1 })
      const b = await createService(prisma, kiloan.id, { sortOrder: 2 })
      const foreign = await createService(prisma, satuan.id, { sortOrder: 1 })
      const { call } = await as()

      const ok = await call('patch', '/services/reorder', {
        categoryId: kiloan.id,
        ids: [b.id, a.id],
      })
      const refused = await call('patch', '/services/reorder', {
        categoryId: kiloan.id,
        ids: [a.id, foreign.id],
      })
      const noCategory = await call('patch', '/services/reorder', { ids: [a.id] })
      const missing = await call('patch', '/services/reorder', { categoryId: MISSING, ids: [a.id] })

      expect(ok.status).toBe(204)
      expect(refused.status).toBe(400)
      expect(noCategory.status).toBe(400)
      expect(missing.status).toBe(404)
      const order = (
        await prisma.service.findMany({
          where: { categoryId: kiloan.id },
          orderBy: { sortOrder: 'asc' },
        })
      ).map((r) => r.id)
      expect(order).toEqual([b.id, a.id])
      expect(
        (await prisma.service.findUniqueOrThrow({ where: { id: foreign.id } })).sortOrder,
      ).toBe(1)
    })
  })

  describe('prices', () => {
    it('creates, lists (inactive too), updates, and deletes prices, with audit rows', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {}, [])
      const { call, admin } = await as()

      const created = await call(
        'post',
        `/services/${service.id}/prices`,
        newPrice({
          label: '  Reguler   2 hari ',
          minQuantity: 2.5,
          turnaroundHours: 48,
          note: 'Termasuk lipat',
          isStartingPrice: true,
        }),
      )
      const priceId = bodyOf<PriceBody>(created).id
      await call(
        'post',
        `/services/${service.id}/prices`,
        newPrice({ label: 'Lama', isActive: false }),
      )
      const updated = await call('patch', `/service-prices/${priceId}`, {
        price: 30000,
        label: 'Reguler 2 hari',
        note: null,
      })
      const list = await call('get', `/services/${service.id}/prices`)
      const removed = await call('delete', `/service-prices/${priceId}`)

      expect(created.status).toBe(201)
      expect(bodyOf<PriceBody>(created)).toMatchObject({
        translations: { id: { label: 'Reguler 2 hari', note: 'Termasuk lipat' } },
        unit: 'ITEM',
        price: 25000,
        minQuantity: 2.5,
        turnaroundHours: 48,
        sortOrder: 1,
      })
      expect(bodyOf<PriceBody>(updated)).toMatchObject({ price: 30000 })
      expect(bodyOf<PriceBody[]>(list).map((p) => [p.translations.id?.label, p.isActive])).toEqual([
        ['Reguler 2 hari', true],
        ['Lama', false],
      ])
      expect(removed.status).toBe(204)
      expect(await prisma.servicePrice.count({ where: { serviceId: service.id } })).toBe(1)
      const logs = await prisma.auditLog.findMany({
        where: { entityType: 'service_price' },
        orderBy: { createdAt: 'asc' },
      })
      expect(logs.map((log) => [log.action, log.adminUserId])).toEqual([
        ['CREATE', admin.id],
        ['CREATE', admin.id],
        ['UPDATE', admin.id],
        ['DELETE', admin.id],
      ])
      expect(JSON.stringify(logs)).not.toContain('Termasuk lipat')
      noSecrets(list.body)
    })

    it('allows price 0 (free) and every unit', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {}, [])
      const { call } = await as()

      for (const unit of ['KG', 'ITEM', 'PAIR', 'SQUARE_METER', 'SET']) {
        const res = await call(
          'post',
          `/services/${service.id}/prices`,
          newPrice({ label: unit + ' gratis', unit, price: 0 }),
        )
        expect(res.status, unit).toBe(201)
        expect(bodyOf<PriceBody>(res).price).toBe(0)
      }
    })

    it('answers 409 for a duplicate label (any letter case) in one service but allows it in another', async () => {
      const category = await createCategory(prisma)
      const first = await createService(prisma, category.id, {}, [{ label: 'Reguler', price: 1 }])
      const second = await createService(prisma, category.id, {}, [])
      const { call } = await as()

      const duplicate = await call(
        'post',
        `/services/${first.id}/prices`,
        newPrice({ label: 'REGULER' }),
      )
      const other = await call(
        'post',
        `/services/${second.id}/prices`,
        newPrice({ label: 'Reguler' }),
      )
      const own = await call(
        'patch',
        `/service-prices/${(await prisma.servicePrice.findFirstOrThrow({ where: { serviceId: first.id } })).id}`,
        { label: 'reguler' },
      )

      expect(duplicate.status).toBe(409)
      expect(other.status).toBe(201)
      expect(own.status).toBe(200)
    })

    it.each([
      ['a negative price', { price: -1 }],
      ['a fractional price', { price: 10.5 }],
      ['a price above 100 000 000', { price: 100_000_001 }],
      ['an unknown unit', { unit: 'LITER' }],
      ['a one-letter label', { label: 'A' }],
      ['a zero minimum quantity', { minQuantity: 0 }],
      ['zero turnaround hours', { turnaroundHours: 0 }],
      ['a too long note', { note: 'x'.repeat(201) }],
    ])('rejects %s', async (_case, override) => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {}, [])
      const { call } = await as()

      const res = await call('post', `/services/${service.id}/prices`, newPrice(override))

      expect(res.status).toBe(400)
      expect(await prisma.servicePrice.count()).toBe(0)
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it('warns when the last active price of an active service is deactivated', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {}, [{ label: 'Satu', price: 1 }])
      const price = await prisma.servicePrice.findFirstOrThrow({ where: { serviceId: service.id } })
      const { call } = await as()

      const res = await call('patch', `/service-prices/${price.id}`, { isActive: false })

      expect(res.status).toBe(200)
      expect(metaOf(res)?.warnings).toEqual([expect.objectContaining({ field: 'prices' })])
    })

    it('answers 404 for missing services and prices', async () => {
      const { call } = await as()

      expect((await call('get', `/services/${MISSING}/prices`)).status).toBe(404)
      expect((await call('post', `/services/${MISSING}/prices`, newPrice())).status).toBe(404)
      expect((await call('patch', `/service-prices/${MISSING}`, { price: 1 })).status).toBe(404)
      expect((await call('delete', `/service-prices/${MISSING}`)).status).toBe(404)
    })

    it('reorders within one service and refuses a price of another service', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {}, [
        { label: 'A', price: 1, sortOrder: 1 },
        { label: 'B', price: 2, sortOrder: 2 },
      ])
      const other = await createService(prisma, category.id, {}, [
        { label: 'C', price: 3, sortOrder: 1 },
      ])
      const [a, b] = await prisma.servicePrice.findMany({
        where: { serviceId: service.id },
        orderBy: { sortOrder: 'asc' },
      })
      const foreign = await prisma.servicePrice.findFirstOrThrow({ where: { serviceId: other.id } })
      const { call } = await as()

      const ok = await call('patch', `/services/${service.id}/prices/reorder`, {
        ids: [b?.id, a?.id],
      })
      const refused = await call('patch', `/services/${service.id}/prices/reorder`, {
        ids: [a?.id, foreign.id],
      })

      expect(ok.status).toBe(204)
      expect(refused.status).toBe(400)
      const order = (
        await prisma.servicePrice.findMany({
          where: { serviceId: service.id },
          orderBy: { sortOrder: 'asc' },
        })
      ).map((r) => r.id)
      expect(order).toEqual([b?.id, a?.id])
      expect(
        (await prisma.servicePrice.findUniqueOrThrow({ where: { id: foreign.id } })).sortOrder,
      ).toBe(1)
    })
  })

  describe('what visitors see after an admin change', () => {
    interface PublicCategory {
      slug: string
      services: { slug: string; prices: { label: string; price: number }[] }[]
    }

    it('shows new services and prices, and hides inactive ones, including services of an inactive category', async () => {
      await createOutlet(prisma, { isPrimary: true })
      const { call, app } = await as()
      const category = bodyOf<CategoryBody>(
        await call('post', '/service-categories', { name: 'Satuan' }),
      )
      const service = bodyOf<ServiceBody>(await call('post', '/services', newService(category.id)))
      const price = bodyOf<PriceBody>(
        await call('post', `/services/${service.id}/prices`, newPrice()),
      )
      await call(
        'post',
        `/services/${service.id}/prices`,
        newPrice({ label: 'Express', price: 40000 }),
      )

      const categories = await request(app).get('/api/v1/service-categories')
      const detail = await request(app).get('/api/v1/services/bed-cover')
      const listed = await request(app).get('/api/v1/services')

      expect(
        bodyOf<PublicCategory[]>(categories)[0]?.services[0]?.prices.map((p) => p.label),
      ).toEqual(['Reguler', 'Express'])
      expect(detail.status).toBe(200)
      expect(bodyOf<{ slug: string }[]>(listed).map((s) => s.slug)).toEqual(['bed-cover'])

      await call('patch', `/service-prices/${price.id}`, { isActive: false })
      const withoutPrice = await request(app).get('/api/v1/services/bed-cover')
      expect(
        bodyOf<{ prices: { label: string }[] }>(withoutPrice).prices.map((p) => p.label),
      ).toEqual(['Express'])

      await call('patch', `/service-categories/${category.id}`, { isActive: false })
      const afterCategory = {
        categories: await request(app).get('/api/v1/service-categories'),
        list: await request(app).get('/api/v1/services'),
        detail: await request(app).get('/api/v1/services/bed-cover'),
        byCategory: await request(app).get(`/api/v1/services?category=${category.id}`),
      }
      expect(bodyOf<PublicCategory[]>(afterCategory.categories)).toEqual([])
      expect(bodyOf<unknown[]>(afterCategory.list)).toEqual([])
      expect(afterCategory.detail.status).toBe(404)
      expect(afterCategory.byCategory.status).toBeLessThan(500)
      expect((await prisma.service.findUniqueOrThrow({ where: { id: service.id } })).isActive).toBe(
        true,
      )

      await call('patch', `/service-categories/${category.id}`, { isActive: true })
      await call('patch', `/services/${service.id}`, { isActive: false })
      expect((await request(app).get('/api/v1/services/bed-cover')).status).toBe(404)
    })
  })

  describe('translations', () => {
    const english = { name: 'Wash and Iron', summary: 'Washed and ironed' }

    it('creates a service with its default and English texts, prices included', async () => {
      const category = await createCategory(prisma)
      const { call } = await as()

      const created = await call('post', '/services', {
        categoryId: category.id,
        translations: {
          id: { name: 'Cuci Setrika', summary: 'Dicuci dan disetrika' },
          en: english,
        },
      })
      const price = await call('post', `/services/${bodyOf<ServiceBody>(created).id}/prices`, {
        unit: 'KG',
        price: 8000,
        translations: { id: { label: 'Reguler' }, en: { label: 'Regular', note: 'Min. 3 kg' } },
      })

      expect(created.status).toBe(201)
      expect(Object.keys(bodyOf<ServiceBody>(created).translations)).toEqual(['id', 'en'])
      expect(bodyOf<ServiceBody>(created).slug).toBe('cuci-setrika')
      expect(bodyOf<PriceBody>(price).translations.en).toEqual({
        label: 'Regular',
        note: 'Min. 3 kg',
      })
    })

    it('rejects a create without the default language or with an unsupported one', async () => {
      const category = await createCategory(prisma)
      const { call } = await as()

      const noDefault = await call('post', '/services', {
        categoryId: category.id,
        translations: { en: english },
      })
      const unsupported = await call('post', '/services', {
        categoryId: category.id,
        translations: { id: { name: 'Cuci', summary: 'Ok' }, fr: english },
      })

      expect(noDefault.status).toBe(400)
      expect(unsupported.status).toBe(400)
      expect(JSON.stringify(unsupported.body)).toContain('translations.fr')
      expect(await prisma.service.count()).toBe(0)
    })

    it('shows each language to visitors with a fallback for the missing one', async () => {
      const category = await createCategory(prisma, { moreTexts: { en: { name: 'By the Kilo' } } })
      const { call, app } = await as()
      await call('post', '/services', {
        categoryId: category.id,
        translations: { id: { name: 'Cuci Setrika', summary: 'S' }, en: english },
      })
      await call('post', '/services', {
        categoryId: category.id,
        translations: { id: { name: 'Hanya Indonesia', summary: 'S' } },
      })

      const res = await request(app).get('/api/v1/services?lang=en')

      expect(
        bodyOf<{ name: string; fallback: boolean }[]>(res).map((s) => [s.name, s.fallback]),
      ).toEqual([
        ['Wash and Iron', false],
        ['Hanya Indonesia', true],
      ])
    })

    it('adds a language with PATCH, searches in every language, and removes one again', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, { name: 'Cuci Setrika' })
      const { call } = await as()

      await call('patch', `/services/${service.id}`, { translations: { en: english } })
      const search = await call('get', '/services?q=ironed')
      const removed = await call('delete', `/services/${service.id}/translations/en`)

      expect(search.status).toBe(200)
      expect(bodyOf<ServiceBody[]>(await call('get', '/services?q=wash')).length).toBe(0)
      expect(removed.status).toBe(204)
      expect((await call('delete', `/services/${service.id}/translations/id`)).status).toBe(400)
      expect(await prisma.serviceTranslation.count({ where: { serviceId: service.id } })).toBe(1)
    })

    it('writes all languages of a price atomically: a label conflict saves nothing', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {}, [
        { label: 'Reguler', price: 1, moreTexts: { en: { label: 'Regular' } } },
        { label: 'Express', price: 2 },
      ])
      const express = await prisma.servicePrice.findFirstOrThrow({
        where: { serviceId: service.id, translations: { some: { label: 'Express' } } },
      })
      const { call } = await as()

      const res = await call('patch', `/service-prices/${express.id}`, {
        price: 999,
        translations: { id: { label: 'Express' }, en: { label: 'regular' } },
      })

      expect(res.status).toBe(409)
      expect(
        await prisma.servicePrice.findUniqueOrThrow({ where: { id: express.id } }),
      ).toMatchObject({ price: 2 })
      expect(
        await prisma.servicePriceTranslation.count({ where: { servicePriceId: express.id } }),
      ).toBe(1)
    })

    it('keeps price labels unique per language only', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {}, [
        { label: 'Reguler', price: 1, moreTexts: { en: { label: 'Regular' } } },
      ])
      const { call } = await as()

      const sameLabelOtherLanguage = await call('post', `/services/${service.id}/prices`, {
        unit: 'KG',
        price: 5,
        translations: { id: { label: 'Cepat' }, en: { label: 'Reguler' } },
      })

      expect(sameLabelOtherLanguage.status).toBe(201)
    })

    it('deletes a category translation, and the default one only through deleting the category', async () => {
      const category = await createCategory(prisma, { moreTexts: { en: { name: 'Kilo' } } })
      const { call } = await as()

      expect(
        (await call('delete', `/service-categories/${category.id}/translations/en`)).status,
      ).toBe(204)
      expect(
        (await call('delete', `/service-categories/${category.id}/translations/id`)).status,
      ).toBe(400)
      expect((await call('delete', `/service-categories/${MISSING}/translations/en`)).status).toBe(
        404,
      )
      expect((await call('delete', `/service-categories/${category.id}`)).status).toBe(204)
      expect(await prisma.serviceCategoryTranslation.count()).toBe(0)
    })

    it('removes price translations together with the price and the service', async () => {
      const category = await createCategory(prisma)
      const service = await createService(prisma, category.id, {}, [
        { label: 'Reguler', price: 1, moreTexts: { en: { label: 'Regular' } } },
      ])
      const { call } = await as()

      await call('delete', `/services/${service.id}`)

      expect(await prisma.servicePriceTranslation.count()).toBe(0)
      expect(await prisma.serviceTranslation.count()).toBe(0)
    })
  })
})
