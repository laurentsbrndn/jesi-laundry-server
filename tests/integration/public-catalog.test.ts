import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createCategory, createMedia, createService } from '../factories/index.js'
import {
  collectKeys,
  createTestApp,
  INTERNAL_FIELDS,
  PUBLIC_CACHE_CONTROL,
} from '../helpers/app.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

interface ServiceBody {
  name: string
  slug: string
  category: { slug: string }
  prices: { price: number; label: string; unit: string }[]
  description?: string
}

describe.skipIf(!hasTestDatabase)('public catalog API (Neon test branch)', () => {
  let prisma: PrismaClient
  const app = createTestApp()

  beforeAll(() => {
    prisma = createTestPrisma()
  })
  beforeEach(async () => {
    await resetDatabase(prisma)
  })
  afterAll(async () => {
    await prisma.$disconnect()
  })

  describe('GET /api/v1/service-categories', () => {
    it('returns active categories with their active services and active prices, ordered', async () => {
      const kiloan = await createCategory(prisma, { name: 'Kiloan', slug: 'kiloan', sortOrder: 2 })
      const satuan = await createCategory(prisma, { name: 'Satuan', slug: 'satuan', sortOrder: 1 })
      await createCategory(prisma, { slug: 'hidden', isActive: false })
      await createService(prisma, kiloan.id, { slug: 'cuci-setrika', name: 'Cuci Setrika' }, [
        { label: 'Reguler', price: 8000, sortOrder: 1 },
        { label: 'Express', price: 12000, sortOrder: 2 },
        { label: 'Lama', price: 1, isActive: false },
      ])
      await createService(prisma, kiloan.id, { slug: 'nonaktif', isActive: false })
      await createService(prisma, satuan.id, { slug: 'jas' })

      const res = await request(app).get('/api/v1/service-categories')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const data = (res.body as { data: { slug: string; services: ServiceBody[] }[] }).data
      expect(data.map((category) => category.slug)).toEqual(['satuan', 'kiloan'])
      const services = data[1]?.services ?? []
      expect(services.map((service) => service.slug)).toEqual(['cuci-setrika'])
      expect(services[0]?.prices.map((price) => price.label)).toEqual(['Reguler', 'Express'])
      expect(services[0]?.prices[0]).toEqual({
        label: 'Reguler',
        unit: 'KG',
        price: 8000,
        isStartingPrice: false,
        minQuantity: null,
        turnaroundHours: null,
        note: null,
      })
    })

    it('does not leak internal fields', async () => {
      const category = await createCategory(prisma)
      await createService(prisma, category.id)

      const res = await request(app).get('/api/v1/service-categories')

      const keys = collectKeys(res.body)
      for (const field of INTERNAL_FIELDS) expect(keys.has(field), field).toBe(false)
      expect(keys.has('id')).toBe(false)
    })
  })

  describe('GET /api/v1/services', () => {
    beforeEach(async () => {
      const kiloan = await createCategory(prisma, { slug: 'kiloan' })
      const satuan = await createCategory(prisma, { slug: 'satuan' })
      const hidden = await createCategory(prisma, { slug: 'hidden', isActive: false })
      await createService(prisma, kiloan.id, { slug: 'a', isFeatured: true, sortOrder: 1 })
      await createService(prisma, kiloan.id, { slug: 'b', sortOrder: 2 })
      await createService(prisma, satuan.id, { slug: 'c', isFeatured: true, sortOrder: 3 })
      await createService(prisma, kiloan.id, { slug: 'inactive', isActive: false })
      await createService(prisma, hidden.id, { slug: 'in-hidden-category' })
    })

    it('lists active services of active categories with pagination meta', async () => {
      const res = await request(app).get('/api/v1/services')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const body = res.body as { data: ServiceBody[]; meta: unknown }
      expect(body.data.map((service) => service.slug)).toEqual(['a', 'b', 'c'])
      expect(body.meta).toEqual({
        page: 1,
        pageSize: 20,
        total: 3,
        totalPages: 1,
        locale: 'id',
        fallback: false,
      })
    })

    it('filters by category slug and by featured', async () => {
      const byCategory = await request(app).get('/api/v1/services?category=kiloan')
      const featured = await request(app).get('/api/v1/services?featured=true')
      const notFeatured = await request(app).get('/api/v1/services?featured=false')
      const both = await request(app).get('/api/v1/services?category=satuan&featured=true')

      const slugs = (res: { body: unknown }) =>
        (res.body as { data: ServiceBody[] }).data.map((service) => service.slug)
      expect(slugs(byCategory)).toEqual(['a', 'b'])
      expect(slugs(featured)).toEqual(['a', 'c'])
      expect(slugs(notFeatured)).toEqual(['b'])
      expect(slugs(both)).toEqual(['c'])
    })

    it('paginates', async () => {
      const res = await request(app).get('/api/v1/services?page=2&pageSize=2')

      const body = res.body as { data: ServiceBody[]; meta: unknown }
      expect(body.data.map((service) => service.slug)).toEqual(['c'])
      expect(body.meta).toEqual({
        page: 2,
        pageSize: 2,
        total: 3,
        totalPages: 2,
        locale: 'id',
        fallback: false,
      })
    })

    it('returns an empty page for an unknown or inactive category', async () => {
      const unknown = await request(app).get('/api/v1/services?category=nope')
      const inactive = await request(app).get('/api/v1/services?category=hidden')

      for (const res of [unknown, inactive]) {
        expect(res.status).toBe(200)
        expect(res.body).toEqual({
          data: [],
          meta: { page: 1, pageSize: 20, total: 0, totalPages: 0, locale: 'id', fallback: false },
        })
      }
    })

    it.each(['page=0', 'pageSize=101', 'featured=maybe', 'category=Bad%20Slug'])(
      'rejects invalid query %s with VALIDATION_ERROR',
      async (query) => {
        const res = await request(app).get(`/api/v1/services?${query}`)

        expect(res.status).toBe(400)
        expect(res.headers['cache-control']).toBe('no-store')
        expect((res.body as { error: { code: string } }).error.code).toBe('VALIDATION_ERROR')
      },
    )

    it('does not leak internal fields', async () => {
      const keys = collectKeys((await request(app).get('/api/v1/services')).body)

      for (const field of INTERNAL_FIELDS) expect(keys.has(field), field).toBe(false)
    })
  })

  describe('GET /api/v1/services/:slug', () => {
    it('returns the detail with description, category, image, and active prices', async () => {
      const category = await createCategory(prisma, { name: 'Kiloan', slug: 'kiloan' })
      const image = await createMedia(prisma)
      await createService(
        prisma,
        category.id,
        { slug: 'cuci-setrika', description: 'Penjelasan lengkap', imageId: image.id },
        [
          { label: 'Reguler', price: 8000 },
          { label: 'Tidak aktif', price: 1, isActive: false },
        ],
      )

      const res = await request(app).get('/api/v1/services/cuci-setrika')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const data = (res.body as { data: ServiceBody & { image: unknown } }).data
      expect(data.description).toBe('Penjelasan lengkap')
      expect(data.category).toEqual({ name: 'Kiloan', slug: 'kiloan' })
      expect(data.prices).toHaveLength(1)
      expect(data.image).toMatchObject({ width: 1200, height: 800 })
    })

    it('answers 404 for unknown, inactive, and services in an inactive category', async () => {
      const hidden = await createCategory(prisma, { isActive: false })
      const active = await createCategory(prisma)
      await createService(prisma, active.id, { slug: 'inactive', isActive: false })
      await createService(prisma, hidden.id, { slug: 'in-hidden' })

      for (const slug of ['missing', 'inactive', 'in-hidden']) {
        const res = await request(app).get(`/api/v1/services/${slug}`)

        expect(res.status, slug).toBe(404)
        expect(res.headers['cache-control'], slug).toBe('no-store')
        expect((res.body as { error: { code: string } }).error.code).toBe('NOT_FOUND')
      }
    })

    it('rejects a malformed slug with 400', async () => {
      expect((await request(app).get('/api/v1/services/Bad_Slug')).status).toBe(400)
    })
  })
})
