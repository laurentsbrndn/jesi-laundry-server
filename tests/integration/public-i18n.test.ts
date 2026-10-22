import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import {
  createBusinessProfile,
  createCategory,
  createFaq,
  createGalleryItem,
  createMedia,
  createOutlet,
  createPromotion,
  createService,
  createTestimonial,
} from '../factories/index.js'
import { createTestApp, json, PUBLIC_CACHE_CONTROL } from '../helpers/app.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

interface Site {
  businessProfile: { whatsappUrl: string }
}

interface Item {
  name?: string
  slug?: string
  fallback?: boolean
  prices?: { label: string }[]
  category?: { name: string }
}

describe.skipIf(!hasTestDatabase)('public API languages (Neon test branch)', () => {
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

  /** One service translated to English, one with Indonesian only. */
  async function seedServices() {
    const category = await createCategory(prisma, {
      name: 'Kiloan',
      slug: 'kiloan',
      moreTexts: { en: { name: 'By the Kilo' } },
    })
    await createService(
      prisma,
      category.id,
      {
        slug: 'cuci-setrika',
        name: 'Cuci Setrika',
        sortOrder: 1,
        description: 'Deskripsi',
        moreTexts: {
          en: { name: 'Wash and Iron', summary: 'Washed and ironed', description: 'Details' },
        },
      },
      [{ label: 'Reguler', price: 8000, moreTexts: { en: { label: 'Regular' } } }],
    )
    await createService(prisma, category.id, { slug: 'setrika', name: 'Setrika', sortOrder: 2 })
  }

  describe('choosing the language', () => {
    it('answers in the default language without ?lang=, with meta.locale', async () => {
      await seedServices()

      const res = await request(app).get('/api/v1/services')

      expect(res.status).toBe(200)
      const items = json<Item[]>(res).data
      expect(items.map((item) => item.name)).toEqual(['Cuci Setrika', 'Setrika'])
      expect(json(res).meta).toMatchObject({ locale: 'id', fallback: false })
    })

    it('answers in English with ?lang=en and flags the items that fell back', async () => {
      await seedServices()

      const res = await request(app).get('/api/v1/services?lang=en')

      const items = json<Item[]>(res).data
      expect(items[0]).toMatchObject({
        name: 'Wash and Iron',
        category: { name: 'By the Kilo' },
        fallback: false,
      })
      expect(items[0]?.prices?.[0]?.label).toBe('Regular')
      expect(items[1]).toMatchObject({ name: 'Setrika', fallback: true })
      expect(json(res).meta).toMatchObject({ locale: 'en', fallback: true })
    })

    it('has no fallback anywhere when everything is translated', async () => {
      const category = await createCategory(prisma, {
        name: 'Kiloan',
        slug: 'kiloan',
        moreTexts: { en: { name: 'Kilo' } },
      })
      await createService(
        prisma,
        category.id,
        { moreTexts: { en: { name: 'Wash', summary: 'S' } } },
        [{ price: 1, moreTexts: { en: { label: 'Regular' } } }],
      )

      const res = await request(app).get('/api/v1/services?lang=en')

      expect(json(res).meta.fallback).toBe(false)
    })

    it('flags a fallback that comes from a nested price label', async () => {
      const category = await createCategory(prisma, { moreTexts: { en: { name: 'Kilo' } } })
      await createService(
        prisma,
        category.id,
        { moreTexts: { en: { name: 'Wash', summary: 'S' } } },
        [{ label: 'Reguler', price: 1 }],
      )

      const res = await request(app).get('/api/v1/services?lang=en')

      expect(json<Item[]>(res).data[0]).toMatchObject({ name: 'Wash', fallback: true })
    })

    it.each(['fr', '', 'EN', 'en-US', 'en,id'])(
      'answers 400 VALIDATION_ERROR for lang=%j',
      async (lang) => {
        const res = await request(app).get('/api/v1/services').query({ lang })

        expect(res.status).toBe(400)
        expect(json(res).error.code).toBe('VALIDATION_ERROR')
        expect(json(res).error.details[0]?.path).toBe('query.lang')
      },
    )

    it('ignores Accept-Language completely: one URL is one language', async () => {
      await seedServices()

      const res = await request(app)
        .get('/api/v1/services')
        .set('Accept-Language', 'en-US,en;q=0.9')

      expect(json<Item[]>(res).data[0]?.name).toBe('Cuci Setrika')
      expect(json(res).meta.locale).toBe('id')
      expect(res.headers.vary ?? '').not.toMatch(/accept-language/i)
    })

    it('shows the requested language on the detail of a service', async () => {
      await seedServices()

      const en = await request(app).get('/api/v1/services/cuci-setrika?lang=en')
      const id = await request(app).get('/api/v1/services/cuci-setrika')

      expect(json(en).data).toMatchObject({ name: 'Wash and Iron', description: 'Details' })
      expect(json(id).data).toMatchObject({ name: 'Cuci Setrika', description: 'Deskripsi' })
    })
  })

  describe('caching', () => {
    it('sends the same CDN cache header for every language and never varies on Accept-Language', async () => {
      await seedServices()

      for (const path of ['/api/v1/services', '/api/v1/services?lang=en', '/api/v1/locales']) {
        const res = await request(app).get(path)
        expect(res.headers['cache-control'], path).toBe(PUBLIC_CACHE_CONTROL)
        expect(res.headers.vary ?? '', path).not.toMatch(/accept-language/i)
      }
    })

    it('gives each language its own ETag and answers 304 per URL', async () => {
      await seedServices()
      const id = await request(app).get('/api/v1/services')
      const en = await request(app).get('/api/v1/services?lang=en')

      expect(id.headers.etag).toBeDefined()
      expect(id.headers.etag).not.toBe(en.headers.etag)
      const again = await request(app)
        .get('/api/v1/services?lang=en')
        .set('If-None-Match', en.headers.etag as string)
      expect(again.status).toBe(304)
    })

    it('does not cache a rejected language', async () => {
      const res = await request(app).get('/api/v1/services?lang=fr')

      expect(res.headers['cache-control']).toBe('no-store')
    })
  })

  describe('GET /api/v1/locales', () => {
    it('lists the supported languages and the default one', async () => {
      const res = await request(app).get('/api/v1/locales')

      expect(res.status).toBe(200)
      expect(json(res).data).toEqual({
        default: 'id',
        supported: [
          { code: 'id', name: 'Bahasa Indonesia' },
          { code: 'en', name: 'English' },
        ],
      })
    })
  })

  describe('the other public endpoints', () => {
    it('translates and flags FAQs, promotions, gallery captions, and testimonials', async () => {
      await createFaq(prisma, {
        question: 'Buka?',
        sortOrder: 1,
        moreTexts: { en: { question: 'Open?', answer: 'Yes' } },
      })
      await createFaq(prisma, { question: 'Jemput?', sortOrder: 2 })
      await createPromotion(prisma, {
        title: 'Diskon',
        moreTexts: { en: { title: 'Discount' } },
      })
      const media = await createMedia(prisma)
      await createGalleryItem(prisma, media.id, {
        caption: 'Toko',
        moreTexts: { en: { caption: 'Shop' } },
      })
      await createTestimonial(prisma, {
        moreTexts: { en: { content: 'Very clean', customerLabel: 'Regular' } },
      })

      const faqs = await request(app).get('/api/v1/faqs?lang=en')
      const promotions = await request(app).get('/api/v1/promotions?lang=en')
      const gallery = await request(app).get('/api/v1/gallery?lang=en')
      const testimonials = await request(app).get('/api/v1/testimonials?lang=en')

      expect(json<{ question: string }[]>(faqs).data.map((faq) => faq.question)).toEqual([
        'Open?',
        'Jemput?',
      ])
      expect(json<{ fallback: boolean }[]>(faqs).data.map((faq) => faq.fallback)).toEqual([
        false,
        true,
      ])
      expect(json(faqs).meta).toEqual({ locale: 'en', fallback: true })
      expect(json<Record<string, unknown>[]>(promotions).data[0]).toMatchObject({
        title: 'Discount',
        fallback: false,
      })
      expect(json<Record<string, unknown>[]>(gallery).data[0]).toMatchObject({
        caption: 'Shop',
        fallback: false,
      })
      expect(json<Record<string, unknown>[]>(testimonials).data[0]).toMatchObject({
        content: 'Very clean',
        customerLabel: 'Regular',
        fallback: false,
      })
    })

    it('translates the business profile and the WhatsApp greeting of the site bundle and outlets', async () => {
      await createBusinessProfile(prisma, {
        tagline: 'Bersih',
        whatsappGreeting: 'Halo',
        moreTexts: { en: { tagline: 'Clean', whatsappGreeting: 'Hello' } },
      })
      await createOutlet(prisma, { isPrimary: true })

      const en = await request(app).get('/api/v1/site?lang=en')
      const id = await request(app).get('/api/v1/site')
      const outlets = await request(app).get('/api/v1/outlets?lang=en')

      expect(json<Site>(en).data.businessProfile).toMatchObject({
        tagline: 'Clean',
        fallback: false,
      })
      expect(decodeURIComponent(json<Site>(en).data.businessProfile.whatsappUrl)).toContain('Hello')
      expect(json<Site>(id).data.businessProfile).toMatchObject({ tagline: 'Bersih' })
      expect(
        decodeURIComponent(
          json<{ contact: { whatsappUrl: string } }[]>(outlets).data[0]?.contact.whatsappUrl ?? '',
        ),
      ).toContain('Hello')
      expect(json(en).meta).toMatchObject({ locale: 'en', fallback: false })
    })

    it('falls back for the business profile when there is no English text', async () => {
      await createBusinessProfile(prisma, { tagline: 'Bersih' })

      const res = await request(app).get('/api/v1/site?lang=en')

      expect(json<Site>(res).data.businessProfile).toMatchObject({
        tagline: 'Bersih',
        fallback: true,
      })
      expect(json(res).meta.fallback).toBe(true)
    })

    it('answers the structured data for a language too', async () => {
      await createBusinessProfile(prisma)

      const res = await request(app).get('/api/v1/site/structured-data?lang=en')

      expect(res.status).toBe(200)
      expect(json(res).meta).toEqual({ locale: 'en', fallback: false })
    })
  })
})
