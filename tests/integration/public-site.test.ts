import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import {
  createBusinessProfile,
  createCategory,
  createFaq,
  createMedia,
  createOperatingHours,
  createOutlet,
  createPromotion,
  createService,
  createTestimonial,
} from '../factories/index.js'
import { createTestApp, PUBLIC_CACHE_CONTROL } from '../helpers/app.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

interface SiteBody {
  businessProfile: {
    name: string
    whatsappUrl: string
    social: { instagramUrl: string | null }
    logo: unknown
  }
  primaryOutlet: { slug: string; operatingHours: unknown[] } | null
  featuredServices: { slug: string; prices: unknown[] }[]
  featuredTestimonials: { customerName: string }[]
  promotions: { slug: string }[]
  faqs: { question: string }[]
}

describe.skipIf(!hasTestDatabase)('public site API (Neon test branch)', () => {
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

  async function seedHomepage() {
    const logo = await createMedia(prisma)
    await createBusinessProfile(prisma, { logoId: logo.id })
    const outlet = await createOutlet(prisma, { slug: 'pusat', isPrimary: true })
    await createOutlet(prisma, { slug: 'cabang', sortOrder: 2 })
    await createOperatingHours(prisma, outlet.id, [
      { dayOfWeek: 1 },
      { dayOfWeek: 7, isClosed: true },
    ])
    const category = await createCategory(prisma)
    await createService(prisma, category.id, { slug: 'unggulan', isFeatured: true }, [
      { price: 6000 },
      { price: 9000 },
    ])
    await createService(prisma, category.id, { slug: 'biasa' })
    await createService(prisma, category.id, {
      slug: 'unggulan-mati',
      isFeatured: true,
      isActive: false,
    })
    await createTestimonial(prisma, { customerName: 'Unggulan', isFeatured: true })
    await createTestimonial(prisma, { customerName: 'Biasa' })
    await createTestimonial(prisma, {
      customerName: 'Menunggu',
      isFeatured: true,
      status: 'PENDING',
    })
    await createPromotion(prisma, { slug: 'berjalan' })
    await createPromotion(prisma, { slug: 'nonaktif', isActive: false })
    await createFaq(prisma, { question: 'Terbit?' })
    await createFaq(prisma, { question: 'Draf?', isPublished: false })
  }

  describe('GET /api/v1/site', () => {
    it('returns the whole homepage bundle with hidden items filtered out', async () => {
      await seedHomepage()

      const res = await request(app).get('/api/v1/site')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const data = (res.body as { data: SiteBody }).data
      expect(Object.keys(data).sort()).toEqual([
        'businessProfile',
        'faqs',
        'featuredServices',
        'featuredTestimonials',
        'primaryOutlet',
        'promotions',
      ])
      expect(data.businessProfile.name).toBe('Jesi Laundry')
      expect(data.businessProfile.whatsappUrl).toBe('https://wa.me/6281200000000?text=Halo%20Jesi')
      expect(data.businessProfile.logo).not.toBeNull()
      expect(data.primaryOutlet?.slug).toBe('pusat')
      expect(data.primaryOutlet?.operatingHours).toHaveLength(2)
      expect(data.featuredServices.map((service) => service.slug)).toEqual(['unggulan'])
      expect(data.featuredServices[0]?.prices).toHaveLength(2)
      expect(data.featuredTestimonials.map((item) => item.customerName)).toEqual(['Unggulan'])
      expect(data.promotions.map((promotion) => promotion.slug)).toEqual(['berjalan'])
      expect(data.faqs.map((faq) => faq.question)).toEqual(['Terbit?'])
    })

    it('returns primaryOutlet null when no outlet is primary', async () => {
      await createBusinessProfile(prisma)
      await createOutlet(prisma, { slug: 'biasa' })

      const data = ((await request(app).get('/api/v1/site')).body as { data: SiteBody }).data

      expect(data.primaryOutlet).toBeNull()
      expect(data.featuredServices).toEqual([])
      expect(data.faqs).toEqual([])
    })

    it('ignores a primary outlet that is inactive', async () => {
      await createBusinessProfile(prisma)
      await createOutlet(prisma, { slug: 'tutup', isPrimary: true, isActive: false })

      const data = ((await request(app).get('/api/v1/site')).body as { data: SiteBody }).data

      expect(data.primaryOutlet).toBeNull()
    })

    it('answers 404 NOT_FOUND when the business profile does not exist', async () => {
      const res = await request(app).get('/api/v1/site')

      expect(res.status).toBe(404)
      expect(res.headers['cache-control']).toBe('no-store')
      expect(res.body).toMatchObject({
        error: { code: 'NOT_FOUND', message: 'Site is not configured' },
      })
    })
  })

  describe('GET /api/v1/site/structured-data', () => {
    it('returns DryCleaningOrLaundry JSON-LD inside the data envelope', async () => {
      await seedHomepage()

      const res = await request(app).get('/api/v1/site/structured-data')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const data = (res.body as { data: Record<string, unknown> }).data
      expect(data).toMatchObject({
        '@context': 'https://schema.org',
        '@type': 'DryCleaningOrLaundry',
        name: 'Jesi Laundry',
        url: 'http://localhost:5173',
        telephone: '+6281200000000',
        priceRange: 'Rp6.000 - Rp9.000',
        sameAs: ['https://instagram.com/jesi'],
        address: { '@type': 'PostalAddress', addressCountry: 'ID', addressRegion: 'DKI Jakarta' },
        geo: { '@type': 'GeoCoordinates', latitude: -6.2, longitude: 106.816666 },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: 'Monday',
            opens: '07:00',
            closes: '21:00',
          },
        ],
      })
      expect(data.logo).toEqual(expect.stringContaining('https://res.cloudinary.com/'))
    })

    it('still works without an outlet or prices', async () => {
      await createBusinessProfile(prisma)

      const data = (
        (await request(app).get('/api/v1/site/structured-data')).body as {
          data: Record<string, unknown>
        }
      ).data

      expect(data['@type']).toBe('DryCleaningOrLaundry')
      expect(data).not.toHaveProperty('address')
      expect(data).not.toHaveProperty('priceRange')
    })

    it('answers 404 without a business profile', async () => {
      expect((await request(app).get('/api/v1/site/structured-data')).status).toBe(404)
    })
  })

  describe('request handling', () => {
    it('echoes X-Request-Id and sets Vary: Origin on public responses', async () => {
      await createBusinessProfile(prisma)

      const res = await request(app)
        .get('/api/v1/site')
        .set('X-Request-Id', 'req_site_12345')
        .set('Origin', 'http://localhost:5173')

      expect(res.headers['x-request-id']).toBe('req_site_12345')
      expect(res.headers.vary).toContain('Origin')
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    })

    it('supports conditional requests via ETag', async () => {
      await createBusinessProfile(prisma)
      const first = await request(app).get('/api/v1/site')
      const etag = first.headers.etag

      const second = await request(app)
        .get('/api/v1/site')
        .set('If-None-Match', etag ?? '')

      expect(etag).toBeTruthy()
      expect(second.status).toBe(304)
    })

    it('does not rate limit nor cache /health', async () => {
      const res = await request(app).get('/api/v1/health')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe('no-store')
      expect((res.body as { data: { db: string } }).data.db).toBe('up')
    })
  })
})
