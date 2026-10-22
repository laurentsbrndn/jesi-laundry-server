import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { adminUserSchema } from '../../src/modules/admin-users/admin-users.openapi.js'
import { auditLogSchema } from '../../src/modules/audit/audit.openapi.js'
import { businessProfileAdminSchema } from '../../src/modules/business-profile/business-profile.admin.openapi.js'
import {
  categoryAdminSchema,
  priceAdminSchema,
  serviceAdminDetailSchema,
  serviceAdminSchema,
} from '../../src/modules/catalog/catalog.admin.openapi.js'
import { faqAdminSchema } from '../../src/modules/faqs/faqs.admin.openapi.js'
import { galleryItemAdminSchema } from '../../src/modules/gallery/gallery.admin.openapi.js'
import { inquiryAdminSchema } from '../../src/modules/inquiries/inquiries.admin.openapi.js'
import { createMediaAdminRouter } from '../../src/modules/media/index.js'
import { mediaAdminSchema, uploadSignatureSchema } from '../../src/modules/media/media.openapi.js'
import {
  outletAdminDetailSchema,
  outletAdminSchema,
  serviceAreaAdminSchema,
} from '../../src/modules/outlets/outlets.admin.openapi.js'
import { promotionAdminSchema } from '../../src/modules/promotions/promotions.admin.openapi.js'
import { testimonialAdminSchema } from '../../src/modules/testimonials/testimonials.admin.openapi.js'
import { dataOf, dataWithWarnings, errorResponseBody, pagedOf } from '../../src/openapi/common.js'
import {
  ALLOWED_ORIGIN,
  createAdmin,
  createAdminTestApp,
  createSessionRow,
} from '../helpers/admin.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'
import { createFakeStorage, storedResource } from '../helpers/fake-storage.js'
import { createCategory, createMedia, createService } from '../factories/index.js'
import { inIndonesian } from '../helpers/translations.js'

/** The contract body writes `{ name, summary }`; the API takes the texts in `translations.id`. */
function textsInIndonesian(path: string, body: unknown): unknown {
  if (/\/prices$|^\/service-prices\//.test(path)) return inIndonesian(body, ['label', 'note'])
  if (path.startsWith('/service-categories')) return inIndonesian(body, ['name', 'description'])
  if (path.startsWith('/services')) return inIndonesian(body, ['name', 'summary', 'description'])
  if (path.startsWith('/faqs')) return inIndonesian(body, ['question', 'answer'])
  if (path.startsWith('/gallery')) return inIndonesian(body, ['caption'])
  if (path.startsWith('/promotions')) {
    return inIndonesian(body, ['title', 'description', 'badgeText', 'terms'])
  }
  if (path.startsWith('/testimonials')) return inIndonesian(body, ['content', 'customerLabel'])
  if (path === '/site') {
    return inIndonesian(body, [
      'tagline',
      'about',
      'whatsappGreeting',
      'metaTitle',
      'metaDescription',
    ])
  }
  return body
}

const DAY = 24 * 60 * 60 * 1000
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString()

/**
 * Every admin response is parsed with the strict OpenAPI schema of its operation, so the document
 * neither misses a field nor invents one. Together with the public contract test this covers every
 * response schema; the compile-time `describesDto` check covers the types.
 */
describe.skipIf(!hasTestDatabase)('OpenAPI admin response contract (Neon test branch)', () => {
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

  async function ownerSession() {
    const fake = createFakeStorage([storedResource({ publicId: 'jesi-laundry/contract-1' })])
    const admin = await createAdmin(prisma, { role: 'OWNER', name: 'Pemilik' })
    const { cookie } = await createSessionRow(prisma, admin.id)
    const { app } = createAdminTestApp({
      mediaAdminRouter: createMediaAdminRouter({ storage: fake.storage }),
    })
    const call = (
      method: 'get' | 'post' | 'patch' | 'put' | 'delete',
      path: string,
      body?: unknown,
    ) => {
      const req = request(app)
        [method](`/api/v1/admin${path}`)
        .set('Cookie', cookie)
        .set('X-Real-IP', '203.0.113.7')
      return method === 'get'
        ? req
        : req.set('Origin', ALLOWED_ORIGIN).send(textsInIndonesian(path, body) as object)
    }
    return { admin, call }
  }

  const parse = <S extends z.ZodType>(schema: S, body: unknown): z.output<S> => schema.parse(body)
  const idOf = (res: { body: unknown }) => (res.body as { data: { id: string } }).data.id

  it('admin users and the audit log', async () => {
    const { admin, call } = await ownerSession()

    const created = await call('post', '/admin-users', {
      email: 'editor@example.id',
      name: 'Editor Baru',
      password: 'a-long-enough-password',
      role: 'EDITOR',
    })
    const id = idOf(created)
    const list = await call('get', '/admin-users')
    const one = await call('get', `/admin-users/${id}`)
    const patched = await call('patch', `/admin-users/${id}`, { name: 'Editor Ubah' })
    const reset = await call('post', `/admin-users/${id}/reset-password`, {
      password: 'another-long-password',
    })
    await prisma.auditLog.create({
      data: {
        adminUserId: null,
        action: 'DELETE',
        entityType: 'maintenance',
        metadata: { source: 'cron', expiredSessions: 1 },
      },
    })
    const audit = await call('get', '/audit-logs')
    const removed = await call('delete', `/admin-users/${id}`)

    expect(created.status).toBe(201)
    expect(parse(dataOf(adminUserSchema), created.body).data.role).toBe('EDITOR')
    expect(parse(pagedOf(adminUserSchema), list.body).data.map((user) => user.id)).toContain(
      admin.id,
    )
    expect(parse(dataOf(adminUserSchema), one.body).data.id).toBe(id)
    expect(parse(dataOf(adminUserSchema), patched.body).data.name).toBe('Editor Ubah')
    expect(reset.status).toBe(204)
    const logs = parse(pagedOf(auditLogSchema), audit.body).data
    expect(logs.some((log) => log.adminUser === null)).toBe(true)
    expect(logs.some((log) => log.adminUser?.id === admin.id)).toBe(true)
    expect(removed.status).toBe(204)
  })

  it('media', async () => {
    const { call } = await ownerSession()
    const existing = await createMedia(prisma)

    const sign = await call('post', '/media/sign')
    const registered = await call('post', '/media', {
      publicId: 'jesi-laundry/contract-1',
      altText: 'Foto',
    })
    const list = await call('get', '/media')
    const patched = await call('patch', `/media/${existing.id}`, { altText: null })
    const removed = await call('delete', `/media/${existing.id}`)

    expect(parse(dataOf(uploadSignatureSchema), sign.body).data.folder).toBe('jesi-laundry')
    expect(parse(dataOf(mediaAdminSchema), registered.body).data.altText).toBe('Foto')
    expect(parse(pagedOf(mediaAdminSchema), list.body).data).toHaveLength(2)
    expect(parse(dataOf(mediaAdminSchema), patched.body).data.altText).toBeNull()
    expect(removed.status).toBe(204)
  })

  it('business profile', async () => {
    const { call } = await ownerSession()

    const missing = await call('get', '/site')
    const created = await call('patch', '/site', {
      name: 'Jesi Laundry',
      whatsappNumber: '0812-0000-0000',
      tagline: 'Bersih',
      instagramUrl: 'https://instagram.com/jesi',
    })
    const one = await call('get', '/site')

    expect(missing.status).toBe(404)
    expect(parse(errorResponseBody, missing.body).error.code).toBe('NOT_FOUND')
    expect(parse(dataOf(businessProfileAdminSchema), created.body).data.whatsappNumber).toBe(
      '+6281200000000',
    )
    expect(parse(dataOf(businessProfileAdminSchema), one.body).data.translations.id?.tagline).toBe(
      'Bersih',
    )
  })

  it('outlets, hours, and service areas (with the coordinate warning)', async () => {
    const { call } = await ownerSession()
    const body = {
      name: 'Jesi Pusat',
      addressLine: 'Jl. A 1',
      district: 'Kec',
      city: 'Jakarta',
      province: 'DKI',
      latitude: -6.2,
      longitude: 106.8,
    }

    const first = await call('post', '/outlets', body)
    const second = await call('post', '/outlets', {
      ...body,
      name: 'Jesi London',
      latitude: 51.5,
      longitude: -0.12,
    })
    const hours = Array.from({ length: 7 }, (_v, index) => ({
      dayOfWeek: index + 1,
      isClosed: index === 6,
      ...(index === 6 ? {} : { opensAt: '07:00', closesAt: '21:00' }),
    }))
    const putHours = await call('put', `/outlets/${idOf(first)}/operating-hours`, { hours })
    const area = await call('post', `/outlets/${idOf(first)}/service-areas`, {
      name: 'Kelurahan A',
      deliveryFee: 5000,
    })
    const area2 = await call('post', `/outlets/${idOf(first)}/service-areas`, {
      name: 'Kelurahan B',
      freeDeliveryMinOrder: 50000,
    })
    const areas = await call('get', `/outlets/${idOf(first)}/service-areas`)
    const patchedArea = await call('patch', `/service-areas/${idOf(area)}`, { deliveryFee: 0 })
    const reorderedAreas = await call('patch', `/outlets/${idOf(first)}/service-areas/reorder`, {
      ids: [idOf(area2), idOf(area)],
    })
    const list = await call('get', '/outlets')
    const one = await call('get', `/outlets/${idOf(first)}`)
    const patched = await call('patch', `/outlets/${idOf(second)}`, { phone: '021 5550123' })
    const primary = await call('post', `/outlets/${idOf(second)}/set-primary`)
    const reordered = await call('patch', '/outlets/reorder', { ids: [idOf(second), idOf(first)] })
    const removedArea = await call('delete', `/service-areas/${idOf(area)}`)
    const removed = await call('delete', `/outlets/${idOf(first)}`)

    expect(parse(dataWithWarnings(outletAdminSchema), first.body).meta).toBeUndefined()
    const warned = parse(dataWithWarnings(outletAdminSchema), second.body)
    expect(warned.meta?.warnings[0]?.field).toBe('latitude,longitude')
    expect(parse(dataOf(outletAdminDetailSchema), putHours.body).data.operatingHours).toHaveLength(
      7,
    )
    expect(parse(dataWithWarnings(serviceAreaAdminSchema), area.body).data.name).toBe('Kelurahan A')
    expect(parse(dataOf(z.array(serviceAreaAdminSchema)), areas.body).data).toHaveLength(2)
    expect(parse(dataWithWarnings(serviceAreaAdminSchema), patchedArea.body).data.deliveryFee).toBe(
      0,
    )
    expect(reorderedAreas.status).toBe(204)
    expect(parse(pagedOf(outletAdminSchema), list.body).data).toHaveLength(2)
    expect(
      parse(dataOf(outletAdminDetailSchema), one.body).data.serviceAreas.map((entry) => entry.name),
    ).toEqual(['Kelurahan B', 'Kelurahan A'])
    expect(parse(dataWithWarnings(outletAdminSchema), patched.body).data.phone).toBe('+62215550123')
    expect(parse(dataOf(outletAdminSchema), primary.body).data.isPrimary).toBe(true)
    expect(reordered.status).toBe(204)
    expect(removedArea.status).toBe(204)
    expect(removed.status).toBe(204)
  })

  it('catalog: categories, services, and prices (with the missing-price warning)', async () => {
    const { call } = await ownerSession()
    const image = await createMedia(prisma)

    const category = await call('post', '/service-categories', {
      name: 'Kiloan',
      description: 'Per kilo',
    })
    const other = await call('post', '/service-categories', { name: 'Satuan' })
    const service = await call('post', '/services', {
      categoryId: idOf(category),
      name: 'Cuci Setrika',
      summary: 'Cuci dan setrika',
      imageId: image.id,
      isFeatured: true,
    })
    const price = await call('post', `/services/${idOf(service)}/prices`, {
      label: 'Reguler',
      unit: 'KG',
      price: 6000,
      minQuantity: 3,
      turnaroundHours: 48,
      note: 'Min 3 kg',
      isStartingPrice: true,
    })
    const price2 = await call('post', `/services/${idOf(service)}/prices`, {
      label: 'Express',
      unit: 'KG',
      price: 0,
    })
    const prices = await call('get', `/services/${idOf(service)}/prices`)
    const patchedPrice = await call('patch', `/service-prices/${idOf(price2)}`, { isActive: false })
    const reorderedPrices = await call('patch', `/services/${idOf(service)}/prices/reorder`, {
      ids: [idOf(price2), idOf(price)],
    })
    const categories = await call('get', '/service-categories')
    const oneCategory = await call('get', `/service-categories/${idOf(category)}`)
    const patchedCategory = await call('patch', `/service-categories/${idOf(category)}`, {
      name: 'Kiloan',
      description: null,
    })
    const services = await call('get', '/services')
    const oneService = await call('get', `/services/${idOf(service)}`)
    const patchedService = await call('patch', `/services/${idOf(service)}`, {
      name: 'Cuci Setrika',
      summary: 'Baru',
    })
    const reorderedServices = await call('patch', '/services/reorder', {
      categoryId: idOf(category),
      ids: [idOf(service)],
    })
    const reorderedCategories = await call('patch', '/service-categories/reorder', {
      ids: [idOf(other), idOf(category)],
    })
    const blocked = await call('delete', `/service-categories/${idOf(category)}`)
    const removedPrice = await call('delete', `/service-prices/${idOf(price)}`)
    const removedService = await call('delete', `/services/${idOf(service)}`)
    const removedCategory = await call('delete', `/service-categories/${idOf(other)}`)

    expect(parse(dataOf(categoryAdminSchema), category.body).data.slug).toBe('kiloan')
    expect(parse(dataWithWarnings(serviceAdminSchema), service.body).meta?.warnings[0]?.field).toBe(
      'prices',
    )
    expect(parse(dataWithWarnings(priceAdminSchema), price.body).meta).toBeUndefined()
    expect(parse(dataWithWarnings(priceAdminSchema), price2.body).data.price).toBe(0)
    expect(parse(dataOf(z.array(priceAdminSchema)), prices.body).data).toHaveLength(2)
    expect(parse(dataWithWarnings(priceAdminSchema), patchedPrice.body).data.isActive).toBe(false)
    expect(reorderedPrices.status).toBe(204)
    expect(parse(pagedOf(categoryAdminSchema), categories.body).data).toHaveLength(2)
    expect(parse(dataOf(categoryAdminSchema), oneCategory.body).data.serviceCount).toBe(1)
    expect(
      parse(dataOf(categoryAdminSchema), patchedCategory.body).data.translations.id?.description,
    ).toBeNull()
    expect(parse(pagedOf(serviceAdminSchema), services.body).data[0]?.activePriceCount).toBe(1)
    expect(parse(dataOf(serviceAdminDetailSchema), oneService.body).data.prices).toHaveLength(2)
    expect(
      parse(dataWithWarnings(serviceAdminSchema), patchedService.body).data.translations.id
        ?.summary,
    ).toBe('Baru')
    expect(reorderedServices.status).toBe(204)
    expect(reorderedCategories.status).toBe(204)
    expect(removedPrice.status).toBe(204)
    expect(removedService.status).toBe(204)
    expect(removedCategory.status).toBe(204)
    expect(blocked.status).toBe(409)
    expect(parse(errorResponseBody, blocked.body).error.code).toBe('CONFLICT')
  })

  it('catalog conflict details list the blocking services', async () => {
    const { call } = await ownerSession()
    const category = await createCategory(prisma)
    await createService(prisma, category.id, { name: 'Cuci Setrika' })

    const blocked = await call('delete', `/service-categories/${category.id}`)

    expect(parse(errorResponseBody, blocked.body).error.details).toEqual([
      { type: 'service', id: expect.any(String) as string, name: 'Cuci Setrika' },
    ])
  })

  it('testimonials', async () => {
    const { call } = await ownerSession()
    const category = await createCategory(prisma)
    const service = await createService(prisma, category.id)
    const avatar = await createMedia(prisma)

    const created = await call('post', '/testimonials', {
      customerName: 'Sari',
      customerLabel: 'Setia',
      rating: 5,
      content: 'Bagus',
      serviceId: service.id,
      avatarId: avatar.id,
      isFeatured: true,
    })
    const second = await call('post', '/testimonials', {
      customerName: 'Budi',
      rating: 4,
      content: 'Oke',
      status: 'PENDING',
    })
    const list = await call('get', '/testimonials')
    const one = await call('get', `/testimonials/${idOf(created)}`)
    const patched = await call('patch', `/testimonials/${idOf(created)}`, { rating: 3 })
    const status = await call('patch', `/testimonials/${idOf(second)}/status`, {
      status: 'APPROVED',
    })
    const reordered = await call('patch', '/testimonials/reorder', {
      ids: [idOf(second), idOf(created)],
    })
    const removed = await call('delete', `/testimonials/${idOf(second)}`)

    const parsed = parse(dataOf(testimonialAdminSchema), created.body).data
    expect(parsed.service?.id).toBe(service.id)
    expect(parsed.avatar).not.toBeNull()
    expect(parse(pagedOf(testimonialAdminSchema), list.body).data).toHaveLength(2)
    expect(parse(dataOf(testimonialAdminSchema), one.body).data.id).toBe(idOf(created))
    expect(parse(dataOf(testimonialAdminSchema), patched.body).data.rating).toBe(3)
    expect(parse(dataOf(testimonialAdminSchema), status.body).data.status).toBe('APPROVED')
    expect(reordered.status).toBe(204)
    expect(removed.status).toBe(204)
  })

  it('gallery and FAQs', async () => {
    const { call } = await ownerSession()
    const media = await createMedia(prisma)

    const item = await call('post', '/gallery', { mediaId: media.id, caption: 'Mesin' })
    const items = await call('get', '/gallery')
    const oneItem = await call('get', `/gallery/${idOf(item)}`)
    const patchedItem = await call('patch', `/gallery/${idOf(item)}`, { isPublished: false })
    const reorderedItems = await call('patch', '/gallery/reorder', { ids: [idOf(item)] })
    const faq = await call('post', '/faqs', {
      question: 'Apakah ada antar jemput?',
      answer: 'Ya.\nGratis.',
    })
    const faqs = await call('get', '/faqs')
    const oneFaq = await call('get', `/faqs/${idOf(faq)}`)
    const patchedFaq = await call('patch', `/faqs/${idOf(faq)}`, { isPublished: false })
    const reorderedFaqs = await call('patch', '/faqs/reorder', { ids: [idOf(faq)] })
    const removedItem = await call('delete', `/gallery/${idOf(item)}`)
    const removedFaq = await call('delete', `/faqs/${idOf(faq)}`)

    expect(parse(dataOf(galleryItemAdminSchema), item.body).data.media).not.toBeNull()
    expect(parse(pagedOf(galleryItemAdminSchema), items.body).data).toHaveLength(1)
    expect(parse(dataOf(galleryItemAdminSchema), oneItem.body).data.id).toBe(idOf(item))
    expect(parse(dataOf(galleryItemAdminSchema), patchedItem.body).data.isPublished).toBe(false)
    expect(reorderedItems.status).toBe(204)
    expect(parse(dataOf(faqAdminSchema), faq.body).data.translations.id?.answer).toBe(
      'Ya.\nGratis.',
    )
    expect(parse(pagedOf(faqAdminSchema), faqs.body).data).toHaveLength(1)
    expect(parse(dataOf(faqAdminSchema), oneFaq.body).data.id).toBe(idOf(faq))
    expect(parse(dataOf(faqAdminSchema), patchedFaq.body).data.isPublished).toBe(false)
    expect(reorderedFaqs.status).toBe(204)
    expect(removedItem.status).toBe(204)
    expect(removedFaq.status).toBe(204)
  })

  it('promotions (with the already-ended warning)', async () => {
    const { call } = await ownerSession()
    const image = await createMedia(prisma)

    const running = await call('post', '/promotions', {
      title: 'Diskon',
      startsAt: iso(-1),
      endsAt: iso(10),
      imageId: image.id,
      badgeText: '20%',
      description: 'Hemat',
      terms: 'S&K',
    })
    const ended = await call('post', '/promotions', {
      title: 'Lama',
      startsAt: iso(-20),
      endsAt: iso(-10),
    })
    const list = await call('get', '/promotions?state=running')
    const one = await call('get', `/promotions/${idOf(running)}`)
    const patched = await call('patch', `/promotions/${idOf(running)}`, {
      title: 'Diskon',
      badgeText: null,
    })
    const reordered = await call('patch', '/promotions/reorder', {
      ids: [idOf(ended), idOf(running)],
    })
    const removed = await call('delete', `/promotions/${idOf(ended)}`)

    const parsedRunning = parse(dataWithWarnings(promotionAdminSchema), running.body)
    expect(parsedRunning.data.state).toBe('running')
    expect(parsedRunning.meta).toBeUndefined()
    expect(parse(dataWithWarnings(promotionAdminSchema), ended.body).meta?.warnings[0]?.field).toBe(
      'endsAt',
    )
    expect(parse(pagedOf(promotionAdminSchema), list.body).data).toHaveLength(1)
    expect(parse(dataOf(promotionAdminSchema), one.body).data.image).not.toBeNull()
    expect(
      parse(dataWithWarnings(promotionAdminSchema), patched.body).data.translations.id?.badgeText,
    ).toBeNull()
    expect(reordered.status).toBe(204)
    expect(removed.status).toBe(204)
  })

  it('inquiries', async () => {
    const { admin, call } = await ownerSession()
    const category = await createCategory(prisma)
    const service = await createService(prisma, category.id)
    const inquiry = await prisma.inquiry.create({
      data: {
        name: 'Sari',
        phone: '+6281234567890',
        email: 'sari@contoh.id',
        message: 'Harga cuci?',
        serviceId: service.id,
        type: 'PRICE_QUESTION',
        ipHash: 'a'.repeat(64),
        userAgent: 'Test',
      },
    })

    const list = await call('get', '/inquiries?q=0812')
    const one = await call('get', `/inquiries/${inquiry.id}`)
    const patched = await call('patch', `/inquiries/${inquiry.id}`, {
      status: 'CONTACTED',
      adminNote: 'Sudah dihubungi',
    })
    const removed = await call('delete', `/inquiries/${inquiry.id}`)

    expect(parse(pagedOf(inquiryAdminSchema), list.body).data).toHaveLength(1)
    expect(parse(dataOf(inquiryAdminSchema), one.body).data.service?.id).toBe(service.id)
    expect(parse(dataOf(inquiryAdminSchema), patched.body).data.handledBy?.id).toBe(admin.id)
    expect(removed.status).toBe(204)
  })

  it('admin errors use the documented envelope', async () => {
    const { call } = await ownerSession()

    const missing = await call('get', '/outlets/0192f3a4-5b6c-7d8e-9f01-23456789abcd')
    const invalid = await call('post', '/outlets', { name: 'x' })

    expect(parse(errorResponseBody, missing.body).error.code).toBe('NOT_FOUND')
    const body = parse(errorResponseBody, invalid.body)
    expect(body.error.code).toBe('VALIDATION_ERROR')
    expect(Array.isArray(body.error.details)).toBe(true)
  })
})
