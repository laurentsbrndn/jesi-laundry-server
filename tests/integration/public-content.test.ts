import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import {
  createCategory,
  createFaq,
  createGalleryItem,
  createMedia,
  createPromotion,
  createService,
  createTestimonial,
} from '../factories/index.js'
import {
  collectKeys,
  createTestApp,
  INTERNAL_FIELDS,
  PUBLIC_CACHE_CONTROL,
} from '../helpers/app.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

const DAY = 24 * 60 * 60 * 1000

describe.skipIf(!hasTestDatabase)('public content API (Neon test branch)', () => {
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

  describe('GET /api/v1/testimonials', () => {
    it('returns approved testimonials only, with pagination meta', async () => {
      await createTestimonial(prisma, { customerName: 'Disetujui 1', sortOrder: 1 })
      await createTestimonial(prisma, { customerName: 'Disetujui 2', sortOrder: 2 })
      await createTestimonial(prisma, { customerName: 'Menunggu', status: 'PENDING' })
      await createTestimonial(prisma, { customerName: 'Ditolak', status: 'REJECTED' })

      const res = await request(app).get('/api/v1/testimonials')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const body = res.body as { data: { customerName: string; rating: number }[]; meta: unknown }
      expect(body.data.map((item) => item.customerName)).toEqual(['Disetujui 1', 'Disetujui 2'])
      expect(body.meta).toEqual({
        page: 1,
        pageSize: 20,
        total: 2,
        totalPages: 1,
        locale: 'id',
        fallback: false,
      })
    })

    it('filters by featured and paginates', async () => {
      await createTestimonial(prisma, { customerName: 'A', isFeatured: true, sortOrder: 1 })
      await createTestimonial(prisma, { customerName: 'B', sortOrder: 2 })
      await createTestimonial(prisma, { customerName: 'C', isFeatured: true, sortOrder: 3 })

      const featured = await request(app).get('/api/v1/testimonials?featured=true')
      const page = await request(app).get('/api/v1/testimonials?pageSize=2&page=2')

      const names = (res: { body: unknown }) =>
        (res.body as { data: { customerName: string }[] }).data.map((item) => item.customerName)
      expect(names(featured)).toEqual(['A', 'C'])
      expect(names(page)).toEqual(['C'])
    })

    it('shows the reviewed service only while it is public, and leaks nothing internal', async () => {
      const category = await createCategory(prisma)
      const active = await createService(prisma, category.id, { slug: 'aktif', name: 'Aktif' })
      const inactive = await createService(prisma, category.id, { slug: 'mati', isActive: false })
      await createTestimonial(prisma, { customerName: 'X', serviceId: active.id, sortOrder: 1 })
      await createTestimonial(prisma, { customerName: 'Y', serviceId: inactive.id, sortOrder: 2 })

      const res = await request(app).get('/api/v1/testimonials')

      const data = (res.body as { data: { service: unknown }[] }).data
      expect(data[0]?.service).toEqual({ name: 'Aktif', slug: 'aktif' })
      expect(data[1]?.service).toBeNull()
      const keys = collectKeys(res.body)
      for (const field of INTERNAL_FIELDS) expect(keys.has(field), field).toBe(false)
    })

    it.each(['page=0', 'pageSize=101', 'featured=1'])('rejects %s with 400', async (query) => {
      expect((await request(app).get(`/api/v1/testimonials?${query}`)).status).toBe(400)
    })
  })

  describe('GET /api/v1/gallery', () => {
    it('returns published items with image url, width, height, and alt', async () => {
      const media = await createMedia(prisma)
      const gallery = await createGalleryItem(prisma, media.id, { caption: 'Toko', sortOrder: 1 })
      const hiddenMedia = await createMedia(prisma)
      await createGalleryItem(prisma, hiddenMedia.id, { isPublished: false })

      const res = await request(app).get('/api/v1/gallery')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const body = res.body as { data: Record<string, unknown>[]; meta: unknown }
      expect(body.data).toHaveLength(1)
      expect(body.data[0]).toEqual({
        id: gallery.id,
        caption: 'Toko',
        image: { url: media.url, width: 1200, height: 800, altText: media.altText },
        fallback: false,
      })
      expect(body.meta).toEqual({
        page: 1,
        pageSize: 20,
        total: 1,
        totalPages: 1,
        locale: 'id',
        fallback: false,
      })
      const keys = collectKeys(res.body)
      for (const field of ['publicId', 'bytes', 'format', 'uploadedById', ...INTERNAL_FIELDS]) {
        expect(keys.has(field), field).toBe(false)
      }
    })

    it('paginates in order', async () => {
      for (const [index, caption] of ['um', 'dua', 'tiga'].entries()) {
        const media = await createMedia(prisma)
        await createGalleryItem(prisma, media.id, { caption, sortOrder: index })
      }

      const res = await request(app).get('/api/v1/gallery?page=2&pageSize=2')

      const body = res.body as { data: { caption: string }[]; meta: unknown }
      expect(body.data.map((item) => item.caption)).toEqual(['tiga'])
      expect(body.meta).toEqual({
        page: 2,
        pageSize: 2,
        total: 3,
        totalPages: 2,
        locale: 'id',
        fallback: false,
      })
    })

    it('rejects an invalid pageSize', async () => {
      expect((await request(app).get('/api/v1/gallery?pageSize=0')).status).toBe(400)
    })
  })

  describe('GET /api/v1/faqs', () => {
    it('returns published FAQs in order and hides unpublished ones', async () => {
      await createFaq(prisma, { question: 'Kedua?', sortOrder: 2 })
      await createFaq(prisma, { question: 'Pertama?', sortOrder: 1 })
      await createFaq(prisma, { question: 'Draf?', isPublished: false })

      const res = await request(app).get('/api/v1/faqs')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const data = (res.body as { data: { question: string; answer: string }[] }).data
      expect(data.map((faq) => faq.question)).toEqual(['Pertama?', 'Kedua?'])
      expect(Object.keys(data[0] ?? {}).sort()).toEqual(['answer', 'fallback', 'id', 'question'])
    })

    it('returns an empty list when nothing is published', async () => {
      expect((await request(app).get('/api/v1/faqs')).body).toEqual({
        data: [],
        meta: { locale: 'id', fallback: false },
      })
    })
  })

  describe('GET /api/v1/promotions', () => {
    it('returns only active promotions whose window contains now', async () => {
      await createPromotion(prisma, { slug: 'berjalan', sortOrder: 1 })
      await createPromotion(prisma, { slug: 'berakhir', endsAt: new Date(Date.now() - DAY) })
      await createPromotion(prisma, {
        slug: 'belum-mulai',
        startsAt: new Date(Date.now() + DAY),
        endsAt: new Date(Date.now() + 2 * DAY),
      })
      await createPromotion(prisma, { slug: 'nonaktif', isActive: false })

      const res = await request(app).get('/api/v1/promotions')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const data = (res.body as { data: { slug: string; startsAt: string; endsAt: string }[] }).data
      expect(data.map((promotion) => promotion.slug)).toEqual(['berjalan'])
      expect(new Date(data[0]?.startsAt ?? '').toISOString()).toBe(data[0]?.startsAt)
      const keys = collectKeys(res.body)
      for (const field of INTERNAL_FIELDS) expect(keys.has(field), field).toBe(false)
    })

    it('includes a promotion that starts or ends inside the same minute window', async () => {
      await createPromotion(prisma, {
        slug: 'hari-ini',
        startsAt: new Date(Date.now() - 1000),
        endsAt: new Date(Date.now() + 60_000),
      })

      const data = ((await request(app).get('/api/v1/promotions')).body as { data: unknown[] }).data

      expect(data).toHaveLength(1)
    })
  })
})
