import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import type { TurnstileVerifier } from '../../src/core/bot/turnstile.js'
import type { BackgroundRunner } from '../../src/core/http/background.js'
import { runInTransaction } from '../../src/core/db/transaction.js'
import { createMemoryRateLimiter } from '../../src/core/rate-limit/memory-rate-limiter.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { auditService } from '../../src/modules/audit/index.js'
import {
  authUserSchema,
  loginResponseSchema,
  meResponseSchema,
} from '../../src/modules/auth/auth.openapi.js'
import { createAuthModule } from '../../src/modules/auth/index.js'
import { businessProfileSchema } from '../../src/modules/business-profile/business-profile.openapi.js'
import {
  categorySchema,
  serviceDetailSchema,
  serviceSchema,
} from '../../src/modules/catalog/catalog.openapi.js'
import { faqSchema } from '../../src/modules/faqs/faqs.openapi.js'
import { galleryItemSchema } from '../../src/modules/gallery/gallery.openapi.js'
import { healthSchema } from '../../src/modules/health/health.openapi.js'
import { inquiryCreatedSchema } from '../../src/modules/inquiries/inquiries.openapi.js'
import { createInquiriesRouter } from '../../src/modules/inquiries/index.js'
import { createMaintenanceController } from '../../src/modules/maintenance/maintenance.controller.js'
import { createMaintenanceInternalRouter } from '../../src/modules/maintenance/maintenance.internal.routes.js'
import { cleanupResultSchema } from '../../src/modules/maintenance/maintenance.openapi.js'
import { createMaintenanceRepository } from '../../src/modules/maintenance/maintenance.repository.js'
import { createMaintenanceService } from '../../src/modules/maintenance/maintenance.service.js'
import { outletDetailSchema, outletSchema } from '../../src/modules/outlets/outlets.openapi.js'
import { promotionSchema } from '../../src/modules/promotions/promotions.openapi.js'
import { testimonialSchema } from '../../src/modules/testimonials/testimonials.openapi.js'
import { localesSchema } from '../../src/core/i18n/locales.openapi.js'
import {
  dataOf,
  errorResponseBody,
  localizedDataOf,
  localizedPagedOf,
} from '../../src/openapi/common.js'
import { siteBundleSchema } from '../../src/openapi/site.js'
import { createTestApp } from '../helpers/app.js'
import { ALLOWED_ORIGIN, PASSWORD, createAdmin, login } from '../helpers/admin.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'
import {
  createBusinessProfile,
  createCategory,
  createFaq,
  createGalleryItem,
  createMedia,
  createOperatingHours,
  createOutlet,
  createPromotion,
  createService,
  createServiceArea,
  createTestimonial,
} from '../factories/index.js'

const CRON_SECRET = 'contract-cron-secret-'.padEnd(40, 'x')

/**
 * The OpenAPI response schemas are strict objects, so parsing a real response proves that the
 * documentation neither misses a field nor invents one. This is the runtime half of the drift guard
 * (the compile-time half is `describesDto`).
 */
describe.skipIf(!hasTestDatabase)('OpenAPI response contract (Neon test branch)', () => {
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

  function buildApp() {
    const turnstile: TurnstileVerifier = { verify: () => Promise.resolve(true) }
    const background: BackgroundRunner = { run: () => undefined }
    const maintenance = createMaintenanceService({
      repository: createMaintenanceRepository(),
      audit: auditService,
      transaction: runInTransaction,
      retention: { spamDays: 30, closedDays: 365 },
      logger: { info: () => undefined },
    })
    return createTestApp({
      auth: createAuthModule({
        loginLimiter: createMemoryRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 }),
        passwordLimiter: createMemoryRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 }),
      }),
      inquiriesRouter: createInquiriesRouter({
        turnstile,
        mailer: null,
        background,
        limiter: { limit: () => Promise.resolve({ allowed: true, remaining: 100, resetAt: 0 }) },
      }),
      internalRouter: createMaintenanceInternalRouter(
        createMaintenanceController(maintenance),
        CRON_SECRET,
      ),
    })
  }

  /** A realistic public catalog: every optional part is filled in at least once. */
  async function seedPublicData() {
    const logo = await createMedia(prisma)
    await createBusinessProfile(prisma, {
      legalName: 'PT Jesi Laundry',
      tagline: 'Bersih, wangi, tepat waktu',
      about: 'Laundry keluarga.',
      moreTexts: { en: { tagline: 'Clean, fresh, on time', about: 'A family laundry.' } },
      phone: '+62215550123',
      email: 'halo@jesi.id',
      foundedYear: 2020,
      metaTitle: 'Jesi Laundry',
      metaDescription: 'Laundry terpercaya',
      logoId: logo.id,
    })
    const photo = await createMedia(prisma)
    const outlet = await createOutlet(prisma, {
      name: 'Jesi Pusat',
      slug: 'pusat',
      isPrimary: true,
      googlePlaceId: 'ChIJabc_123',
    })
    await prisma.outlet.update({
      where: { id: outlet.id },
      data: {
        photoId: photo.id,
        postalCode: '10110',
        village: 'Kelurahan A',
        phone: '+62215550123',
        googleMapsUrl: 'https://maps.app.goo.gl/AbC',
      },
    })
    await createOperatingHours(prisma, outlet.id, [
      { dayOfWeek: 1 },
      { dayOfWeek: 7, isClosed: true },
    ])
    await createServiceArea(prisma, outlet.id, { name: 'Kelurahan A' })
    await createOutlet(prisma, { name: 'Jesi Cabang', slug: 'cabang', sortOrder: 2 })

    const serviceImage = await createMedia(prisma)
    const category = await createCategory(prisma, {
      name: 'Kiloan',
      slug: 'kiloan',
      moreTexts: { en: { name: 'By the Kilo' } },
    })
    const service = await createService(
      prisma,
      category.id,
      {
        name: 'Cuci Setrika',
        slug: 'cuci-setrika',
        isFeatured: true,
        description: 'Cuci dan setrika',
        imageId: serviceImage.id,
        moreTexts: { en: { name: 'Wash and Iron', summary: 'Washed and ironed' } },
      },
      [
        { label: 'Reguler', price: 6000, moreTexts: { en: { label: 'Regular' } } },
        { label: 'Express', price: 9000, unit: 'KG' },
      ],
    )
    await prisma.servicePrice.updateMany({
      where: { serviceId: service.id, translations: { some: { label: 'Reguler' } } },
      data: { isStartingPrice: true, minQuantity: 3, turnaroundHours: 48 },
    })
    await prisma.servicePriceTranslation.updateMany({
      where: { label: 'Reguler' },
      data: { note: 'Minimal 3 kg' },
    })

    const avatar = await createMedia(prisma)
    const testimonial = await createTestimonial(prisma, { isFeatured: true, serviceId: service.id })
    await prisma.testimonial.update({
      where: { id: testimonial.id },
      data: { avatarId: avatar.id },
    })
    await prisma.testimonialTranslation.updateMany({
      where: { testimonialId: testimonial.id },
      data: { customerLabel: 'Pelanggan setia' },
    })
    await createGalleryItem(prisma, (await createMedia(prisma)).id, { caption: 'Mesin cuci' })
    await createFaq(prisma)
    const promo = await createPromotion(prisma, {
      title: 'Diskon',
      slug: 'diskon',
      moreTexts: { en: { title: 'Discount' } },
    })
    await prisma.promotion.update({
      where: { id: promo.id },
      data: { imageId: (await createMedia(prisma)).id },
    })
    await prisma.promotionTranslation.updateMany({
      where: { promotionId: promo.id, locale: 'id' },
      data: { description: 'Diskon 20%', badgeText: '20%', terms: 'S&K berlaku' },
    })
  }

  const parse = <S extends z.ZodType>(schema: S, body: unknown): z.output<S> => schema.parse(body)

  describe('public endpoints', () => {
    it('GET /health', async () => {
      const res = await request(buildApp()).get('/api/v1/health')

      expect(res.status).toBe(200)
      expect(parse(dataOf(healthSchema), res.body).data).toEqual({ status: 'ok', db: 'up' })
    })

    it('GET /site and /site/structured-data', async () => {
      await seedPublicData()
      const app = buildApp()

      const site = await request(app).get('/api/v1/site')
      const structured = await request(app).get('/api/v1/site/structured-data')

      expect(site.status).toBe(200)
      const bundle = parse(localizedDataOf(siteBundleSchema), site.body).data
      expect(bundle.primaryOutlet?.slug).toBe('pusat')
      expect(bundle.featuredServices).toHaveLength(1)
      expect(bundle.featuredTestimonials).toHaveLength(1)
      expect(bundle.promotions).toHaveLength(1)
      expect(bundle.faqs).toHaveLength(1)
      expect(
        parse(dataOf(businessProfileSchema), { data: bundle.businessProfile }).data.logo,
      ).not.toBeNull()
      expect(structured.status).toBe(200)
      expect(
        parse(localizedDataOf(z.record(z.string(), z.unknown())), structured.body).data['@type'],
      ).toBeDefined()
    })

    it('GET /outlets and /outlets/{slug}', async () => {
      await seedPublicData()
      const app = buildApp()

      const list = await request(app).get('/api/v1/outlets')
      const detail = await request(app).get('/api/v1/outlets/pusat')

      expect(parse(localizedDataOf(z.array(outletSchema)), list.body).data).toHaveLength(2)
      const outlet = parse(localizedDataOf(outletDetailSchema), detail.body).data
      expect(outlet.serviceAreas).toHaveLength(1)
      expect(outlet.operatingHours.length).toBeGreaterThan(0)
    })

    it('GET /service-categories, /services, and /services/{slug}', async () => {
      await seedPublicData()
      const app = buildApp()

      const categories = await request(app).get('/api/v1/service-categories')
      const services = await request(app).get('/api/v1/services?featured=true')
      const detail = await request(app).get('/api/v1/services/cuci-setrika')

      expect(
        parse(localizedDataOf(z.array(categorySchema)), categories.body).data[0]?.services,
      ).toHaveLength(1)
      const page = parse(localizedPagedOf(serviceSchema), services.body)
      expect(page.meta).toEqual({
        page: 1,
        pageSize: 20,
        total: 1,
        totalPages: 1,
        locale: 'id',
        fallback: false,
      })
      const service = parse(localizedDataOf(serviceDetailSchema), detail.body).data
      expect(service.prices.map((price) => price.label)).toEqual(['Reguler', 'Express'])
      expect(service.prices[0]).toMatchObject({
        isStartingPrice: true,
        minQuantity: 3,
        turnaroundHours: 48,
      })
    })

    it('GET /testimonials, /gallery, /faqs, and /promotions', async () => {
      await seedPublicData()
      const app = buildApp()

      const testimonials = await request(app).get('/api/v1/testimonials')
      const gallery = await request(app).get('/api/v1/gallery')
      const faqs = await request(app).get('/api/v1/faqs')
      const promotions = await request(app).get('/api/v1/promotions')

      expect(
        parse(localizedPagedOf(testimonialSchema), testimonials.body).data[0]?.service,
      ).toMatchObject({
        slug: 'cuci-setrika',
      })
      expect(parse(localizedPagedOf(galleryItemSchema), gallery.body).data).toHaveLength(1)
      expect(parse(localizedDataOf(z.array(faqSchema)), faqs.body).data).toHaveLength(1)
      expect(
        parse(localizedDataOf(z.array(promotionSchema)), promotions.body).data[0],
      ).toMatchObject({
        slug: 'diskon',
        badgeText: '20%',
      })
    })

    it('answers the same schemas in English with ?lang=en, and GET /locales', async () => {
      await seedPublicData()
      const app = buildApp()

      const site = await request(app).get('/api/v1/site?lang=en')
      const services = await request(app).get('/api/v1/services?lang=en')
      const detail = await request(app).get('/api/v1/services/cuci-setrika?lang=en')
      const locales = await request(app).get('/api/v1/locales')
      const rejected = await request(app).get('/api/v1/services?lang=fr')

      expect(parse(localizedDataOf(siteBundleSchema), site.body).meta.locale).toBe('en')
      expect(parse(localizedPagedOf(serviceSchema), services.body).data[0]?.name).toBe(
        'Wash and Iron',
      )
      const service = parse(localizedDataOf(serviceDetailSchema), detail.body).data
      expect(service.prices.map((price) => price.label)).toEqual(['Regular', 'Express'])
      expect(service.fallback).toBe(true)
      const list = parse(dataOf(localesSchema), locales.body).data
      expect(list).toEqual({
        default: 'id',
        supported: [
          { code: 'id', name: 'Bahasa Indonesia' },
          { code: 'en', name: 'English' },
        ],
      })
      expect(rejected.status).toBe(400)
      expect(parse(errorResponseBody, rejected.body).error.code).toBe('VALIDATION_ERROR')
    })

    it('POST /inquiries', async () => {
      const res = await request(buildApp())
        .post('/api/v1/inquiries')
        .set('Origin', ALLOWED_ORIGIN)
        .send({
          name: 'Sari Dewi',
          phone: '0812-3456-7890',
          message: 'Berapa harga cuci selimut?',
          turnstileToken: 'x',
        })

      expect(res.status).toBe(201)
      expect(parse(dataOf(inquiryCreatedSchema), res.body).data.id).toHaveLength(36)
    })
  })

  describe('errors', () => {
    it('answers the documented error envelope for 404, 400, 401, and 403', async () => {
      const app = buildApp()
      const responses = await Promise.all([
        request(app).get('/api/v1/outlets/does-not-exist'),
        request(app).get('/api/v1/services?page=0'),
        request(app).get('/api/v1/admin/auth/me'),
        request(app).post('/api/v1/admin/auth/login').send({ email: 'a@b.id', password: 'x' }),
      ])

      expect(responses.map((res) => res.status)).toEqual([404, 400, 401, 403])
      for (const res of responses) {
        const body = parse(errorResponseBody, res.body)
        expect(body.error.requestId).toBe(res.headers['x-request-id'])
      }
      expect(parse(errorResponseBody, responses[1]?.body).error.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('auth', () => {
    it('login, me, change password, and logout', async () => {
      const admin = await createAdmin(prisma, { role: 'OWNER' })
      const app = buildApp()

      const signedIn = await login(app, admin.email, PASSWORD)
      const cookie =
        (signedIn.headers['set-cookie'] as unknown as string[] | undefined)?.[0]?.split(';')[0] ??
        ''
      const me = await request(app).get('/api/v1/admin/auth/me').set('Cookie', cookie)
      const changed = await request(app)
        .patch('/api/v1/admin/auth/password')
        .set('Cookie', cookie)
        .set('Origin', ALLOWED_ORIGIN)
        .send({ currentPassword: PASSWORD, newPassword: 'a-new-long-password-1' })
      const out = await request(app).post('/api/v1/admin/auth/logout').set('Origin', ALLOWED_ORIGIN)

      expect(signedIn.status).toBe(200)
      expect(parse(loginResponseSchema, signedIn.body).data.user).toEqual(
        parse(authUserSchema, {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: 'OWNER',
        }),
      )
      expect(parse(meResponseSchema, me.body).data.user.id).toBe(admin.id)
      expect(changed.status).toBe(204)
      expect(out.status).toBe(204)
    })
  })

  describe('internal', () => {
    it('GET /internal/cron/cleanup', async () => {
      const res = await request(buildApp())
        .get('/api/v1/internal/cron/cleanup')
        .set('Authorization', `Bearer ${CRON_SECRET}`)

      expect(res.status).toBe(200)
      expect(parse(dataOf(cleanupResultSchema), res.body).data).toEqual({
        expiredSessions: 0,
        expiredRateLimits: 0,
        spamInquiries: 0,
        closedInquiries: 0,
      })
    })
  })
})
