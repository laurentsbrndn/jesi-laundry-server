import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import {
  createBusinessProfile,
  createOperatingHours,
  createOutlet,
  createServiceArea,
} from '../factories/index.js'
import {
  collectKeys,
  createTestApp,
  INTERNAL_FIELDS,
  PUBLIC_CACHE_CONTROL,
} from '../helpers/app.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

interface OutletBody {
  name: string
  slug: string
  contact: { whatsappUrl: string | null }
  location: { directionsUrl: string; searchUrl: string; googlePlaceId: string | null }
  operatingHours: {
    dayOfWeek: number
    isClosed: boolean
    opensAt: string | null
    closesAt: string | null
  }[]
  serviceAreas?: { name: string; deliveryFee: number }[]
  timezone: string
}

describe.skipIf(!hasTestDatabase)('public outlets API (Neon test branch)', () => {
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

  describe('GET /api/v1/outlets', () => {
    it('lists only active outlets in sort order with hours as HH:mm', async () => {
      await createBusinessProfile(prisma)
      const second = await createOutlet(prisma, { slug: 'kedua', sortOrder: 2 })
      const first = await createOutlet(prisma, {
        slug: 'pertama',
        sortOrder: 1,
        googlePlaceId: 'ChIJabc',
      })
      await createOutlet(prisma, { slug: 'tutup', isActive: false })
      await createOperatingHours(prisma, first.id, [
        { dayOfWeek: 1, opensAtMinute: 420, closesAtMinute: 1260 },
        { dayOfWeek: 7, isClosed: true },
      ])
      await createOperatingHours(prisma, second.id, [])

      const res = await request(app).get('/api/v1/outlets')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const data = (res.body as { data: OutletBody[] }).data
      expect(data.map((outlet) => outlet.slug)).toEqual(['pertama', 'kedua'])
      expect(data[0]?.operatingHours).toEqual([
        { dayOfWeek: 1, isClosed: false, opensAt: '07:00', closesAt: '21:00' },
        { dayOfWeek: 7, isClosed: true, opensAt: null, closesAt: null },
      ])
      expect(data[0]?.timezone).toBe('Asia/Jakarta')
      expect(data[0]?.location.directionsUrl).toContain('destination_place_id=ChIJabc')
      expect(data[1]?.location.googlePlaceId).toBeNull()
      expect(data[1]?.location.directionsUrl).not.toContain('place_id')
    })

    it('falls back to the business WhatsApp number, and prefers the outlet number', async () => {
      await createBusinessProfile(prisma)
      await createOutlet(prisma, { slug: 'a', sortOrder: 1 })
      await createOutlet(prisma, { slug: 'b', sortOrder: 2, whatsappNumber: '+6281399999999' })

      const data = ((await request(app).get('/api/v1/outlets')).body as { data: OutletBody[] }).data

      expect(data[0]?.contact.whatsappUrl).toBe('https://wa.me/6281200000000?text=Halo%20Jesi')
      expect(data[1]?.contact.whatsappUrl).toBe('https://wa.me/6281399999999?text=Halo%20Jesi')
    })

    it('works without a business profile (default timezone, no WhatsApp url)', async () => {
      await createOutlet(prisma, { slug: 'a' })

      const data = ((await request(app).get('/api/v1/outlets')).body as { data: OutletBody[] }).data

      expect(data[0]?.timezone).toBe('Asia/Jakarta')
      expect(data[0]?.contact.whatsappUrl).toBeNull()
    })

    it('returns an empty list when there are no outlets', async () => {
      const res = await request(app).get('/api/v1/outlets')

      expect(res.body).toEqual({ data: [], meta: { locale: 'id', fallback: false } })
    })

    it('does not leak internal fields', async () => {
      await createOutlet(prisma)

      const keys = collectKeys((await request(app).get('/api/v1/outlets')).body)

      for (const field of INTERNAL_FIELDS) expect(keys.has(field), field).toBe(false)
      expect(keys.has('id')).toBe(false)
    })
  })

  describe('GET /api/v1/outlets/:slug', () => {
    it('returns the outlet with active service areas only, in order', async () => {
      const outlet = await createOutlet(prisma, { slug: 'pusat' })
      const other = await createOutlet(prisma, { slug: 'lain' })
      await createServiceArea(prisma, outlet.id, {
        name: 'B Area',
        sortOrder: 2,
        deliveryFee: 8000,
      })
      await createServiceArea(prisma, outlet.id, { name: 'A Area', sortOrder: 1, deliveryFee: 0 })
      await createServiceArea(prisma, outlet.id, { name: 'Nonaktif', isActive: false })
      await createServiceArea(prisma, other.id, { name: 'Outlet lain' })

      const res = await request(app).get('/api/v1/outlets/pusat')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe(PUBLIC_CACHE_CONTROL)
      const data = (res.body as { data: OutletBody }).data
      expect(data.serviceAreas).toEqual([
        { name: 'A Area', deliveryFee: 0, freeDeliveryMinOrder: null },
        { name: 'B Area', deliveryFee: 8000, freeDeliveryMinOrder: null },
      ])
    })

    it('answers 404 for unknown and inactive outlets, and 400 for a malformed slug', async () => {
      await createOutlet(prisma, { slug: 'tutup', isActive: false })

      const missing = await request(app).get('/api/v1/outlets/missing')
      const inactive = await request(app).get('/api/v1/outlets/tutup')
      const malformed = await request(app).get('/api/v1/outlets/Bad_Slug')

      expect(missing.status).toBe(404)
      expect(inactive.status).toBe(404)
      expect(missing.headers['cache-control']).toBe('no-store')
      expect(malformed.status).toBe(400)
    })
  })
})
