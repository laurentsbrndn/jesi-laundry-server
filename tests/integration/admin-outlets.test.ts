import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { runInTransaction } from '../../src/core/db/transaction.js'
import { hashIp } from '../../src/core/security/hash.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createOutletsAdminRepository } from '../../src/modules/outlets/outlets.admin.repository.js'
import { createOutletsAdminService } from '../../src/modules/outlets/outlets.admin.service.js'
import { assertMediaExists } from '../../src/modules/media/index.js'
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
  createOperatingHours,
  createOutlet,
  createServiceArea,
} from '../factories/index.js'

const IP = '203.0.113.7'
const ID_NOT_FOUND = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

const newOutlet = {
  name: 'Jesi Laundry Cabang',
  addressLine: 'Jl. Baru 2',
  district: 'Kecamatan Baru',
  city: 'Bandung',
  province: 'Jawa Barat',
  latitude: -6.9,
  longitude: 107.6,
}

interface OutletBody {
  id: string
  name: string
  slug: string
  isPrimary: boolean
  isActive: boolean
  sortOrder: number
  photo: { url: string } | null
  operatingHours?: {
    dayOfWeek: number
    isClosed: boolean
    opensAt: string | null
    closesAt: string | null
  }[]
  serviceAreas?: { id: string; name: string; sortOrder: number }[]
}

const week = (override: (day: number) => object = () => ({})) =>
  Array.from({ length: 7 }, (_v, index) => ({
    dayOfWeek: index + 1,
    isClosed: false,
    opensAt: '07:00',
    closesAt: '21:00',
    ...override(index + 1),
  }))

describe.skipIf(!hasTestDatabase)('admin outlets API (Neon test branch)', () => {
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

  async function as(role: 'OWNER' | 'EDITOR' = 'OWNER') {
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
  const noSecrets = (body: unknown) => {
    const keys = collectKeys(body)
    for (const key of SECRET_KEYS) expect(keys.has(key), key).toBe(false)
  }

  describe('access control', () => {
    it('lets EDITOR use service areas only; everything else under /outlets is OWNER only', async () => {
      const outlet = await createOutlet(prisma, { isPrimary: true })
      const area = await createServiceArea(prisma, outlet.id)
      const { call } = await as('EDITOR')

      const forbidden = await Promise.all([
        call('get', '/outlets'),
        call('post', '/outlets', newOutlet),
        call('get', `/outlets/${outlet.id}`),
        call('patch', `/outlets/${outlet.id}`, { city: 'X' }),
        call('delete', `/outlets/${outlet.id}`),
        call('patch', '/outlets/reorder', { ids: [outlet.id] }),
        call('post', `/outlets/${outlet.id}/set-primary`),
        call('put', `/outlets/${outlet.id}/operating-hours`, { hours: week() }),
      ])
      const allowed = [
        await call('get', `/outlets/${outlet.id}/service-areas`),
        await call('post', `/outlets/${outlet.id}/service-areas`, { name: 'Area Baru' }),
        await call('patch', `/service-areas/${area.id}`, { deliveryFee: 1000 }),
        await call('patch', `/outlets/${outlet.id}/service-areas/reorder`, { ids: [area.id] }),
        await call('delete', `/service-areas/${area.id}`),
      ]

      for (const res of forbidden) expect(res.status).toBe(403)
      expect(allowed.map((res) => res.status)).toEqual([200, 201, 200, 204, 204])
      expect((await prisma.outlet.findUniqueOrThrow({ where: { id: outlet.id } })).city).toBe(
        'Jakarta',
      )
    })

    it('answers 401 without a session and 403 without an allowed Origin', async () => {
      const outlet = await createOutlet(prisma)
      const { app, cookie } = await as('OWNER')

      const anonymous = await Promise.all([
        request(app).get('/api/v1/admin/outlets'),
        request(app).get(`/api/v1/admin/outlets/${outlet.id}/service-areas`),
      ])
      const noOrigin = await request(app)
        .post('/api/v1/admin/outlets')
        .set('Cookie', cookie)
        .send(newOutlet)

      expect(anonymous.map((res) => res.status)).toEqual([401, 401])
      expect(noOrigin.status).toBe(403)
      expect(await prisma.outlet.count()).toBe(1)
    })
  })

  describe('create', () => {
    it('creates an outlet, generates a slug, makes the first one primary, and audits it', async () => {
      const { call, admin } = await as()

      const res = await call('post', '/outlets', {
        ...newOutlet,
        phone: '(021) 555 0123',
        postalCode: '40111',
      })

      expect(res.status).toBe(201)
      expect(bodyOf<OutletBody>(res)).toMatchObject({
        name: 'Jesi Laundry Cabang',
        slug: 'jesi-laundry-cabang',
        isPrimary: true,
        isActive: true,
        sortOrder: 1,
        phone: '+62215550123',
        postalCode: '40111',
      })
      expect((res.body as { meta?: unknown }).meta).toBeUndefined()
      noSecrets(res.body)
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'CREATE',
        entityType: 'outlet',
        entityId: bodyOf<OutletBody>(res).id,
        ipHash: hashIp(IP),
      })
      expect(JSON.stringify(log)).not.toContain('Jl. Baru')
    })

    it('keeps the existing primary, appends to the order, and suffixes duplicate slugs', async () => {
      const { call } = await as()

      const first = await call('post', '/outlets', newOutlet)
      const second = await call('post', '/outlets', newOutlet)
      const third = await call('post', '/outlets', newOutlet)

      expect(bodyOf<OutletBody>(first)).toMatchObject({
        slug: 'jesi-laundry-cabang',
        isPrimary: true,
        sortOrder: 1,
      })
      expect(bodyOf<OutletBody>(second)).toMatchObject({
        slug: 'jesi-laundry-cabang-2',
        isPrimary: false,
        sortOrder: 2,
      })
      expect(bodyOf<OutletBody>(third)).toMatchObject({
        slug: 'jesi-laundry-cabang-3',
        isPrimary: false,
        sortOrder: 3,
      })
      expect(await prisma.outlet.count({ where: { isPrimary: true } })).toBe(1)
    })

    it('never makes an inactive outlet primary', async () => {
      const { call } = await as()

      const res = await call('post', '/outlets', { ...newOutlet, isActive: false })

      expect(bodyOf<OutletBody>(res).isPrimary).toBe(false)
      expect(await prisma.outlet.count({ where: { isPrimary: true } })).toBe(0)
    })

    it('answers 409 for a taken supplied slug and accepts a free one', async () => {
      await createOutlet(prisma, { slug: 'pusat' })
      const { call } = await as()

      const taken = await call('post', '/outlets', { ...newOutlet, slug: 'pusat' })
      const free = await call('post', '/outlets', { ...newOutlet, slug: 'cabang-bandung' })

      expect(taken.status).toBe(409)
      expect(bodyOf<OutletBody>(free).slug).toBe('cabang-bandung')
    })

    it('ignores isPrimary and sortOrder from the client', async () => {
      await createOutlet(prisma, { isPrimary: true })
      const { call } = await as()

      const res = await call('post', '/outlets', { ...newOutlet, isPrimary: true, sortOrder: 99 })

      expect(bodyOf<OutletBody>(res)).toMatchObject({ isPrimary: false, sortOrder: 1 })
      expect(await prisma.outlet.count({ where: { isPrimary: true } })).toBe(1)
    })

    it('warns about coordinates outside Indonesia but still saves them', async () => {
      const { call } = await as()

      const res = await call('post', '/outlets', { ...newOutlet, latitude: 51.5, longitude: -0.12 })

      expect(res.status).toBe(201)
      expect((res.body as { meta: { warnings: { field: string }[] } }).meta.warnings).toEqual([
        expect.objectContaining({ field: 'latitude,longitude' }),
      ])
      expect(await prisma.outlet.count()).toBe(1)
    })

    it('answers 400 on the field for a photo that does not exist, and stores a real one', async () => {
      const photo = await createMedia(prisma)
      const { call } = await as()

      const bad = await call('post', '/outlets', { ...newOutlet, photoId: ID_NOT_FOUND })
      const good = await call('post', '/outlets', { ...newOutlet, photoId: photo.id })

      expect(bad.status).toBe(400)
      expect((bad.body as { error: { details: { path: string }[] } }).error.details[0]?.path).toBe(
        'body.photoId',
      )
      expect(bodyOf<OutletBody>(good).photo?.url).toBe(photo.url)
      expect(await prisma.outlet.count()).toBe(1)
    })

    it.each([
      ['a missing city', { city: undefined }],
      ['latitude 91', { latitude: 91 }],
      ['longitude -181', { longitude: -181 }],
      ['an http Maps link', { googleMapsUrl: 'http://maps.google.com/?q=1,1' }],
      ['a Maps link on another site', { googleMapsUrl: 'https://evil.example/maps' }],
      ['a bad postal code', { postalCode: '123' }],
      ['an invalid phone', { phone: 'abc' }],
    ])('rejects %s and creates nothing', async (_case, override) => {
      const { call } = await as()

      const res = await call('post', '/outlets', { ...newOutlet, ...override })

      expect(res.status).toBe(400)
      expect(await prisma.outlet.count()).toBe(0)
      expect(await prisma.auditLog.count()).toBe(0)
    })
  })

  describe('list and detail', () => {
    it('lists in sort order with filters and pagination', async () => {
      await createOutlet(prisma, { name: 'Zeta', slug: 'zeta', sortOrder: 1 })
      await createOutlet(prisma, { name: 'Alpha Bandung', slug: 'alpha', sortOrder: 2 })
      await createOutlet(prisma, { name: 'Tutup', slug: 'tutup', sortOrder: 3, isActive: false })
      const { call } = await as()
      const names = (res: { body: unknown }) =>
        bodyOf<OutletBody[]>(res).map((outlet) => outlet.name)

      const all = await call('get', '/outlets')
      const inactive = await call('get', '/outlets?isActive=false')
      const search = await call('get', '/outlets?q=ALPHA')
      const paged = await call('get', '/outlets?pageSize=2&page=2')

      expect(names(all)).toEqual(['Zeta', 'Alpha Bandung', 'Tutup'])
      expect((all.body as { meta: unknown }).meta).toEqual({
        page: 1,
        pageSize: 20,
        total: 3,
        totalPages: 1,
      })
      expect(names(inactive)).toEqual(['Tutup'])
      expect(names(search)).toEqual(['Alpha Bandung'])
      expect(names(paged)).toEqual(['Tutup'])
      noSecrets(all.body)
    })

    it('returns the detail with hours and service areas (inactive ones too), 404, and 400', async () => {
      const outlet = await createOutlet(prisma)
      await createOperatingHours(prisma, outlet.id, [
        { dayOfWeek: 1 },
        { dayOfWeek: 7, isClosed: true },
      ])
      await createServiceArea(prisma, outlet.id, { name: 'Aktif', sortOrder: 1 })
      await createServiceArea(prisma, outlet.id, {
        name: 'Nonaktif',
        sortOrder: 2,
        isActive: false,
      })
      const { call } = await as()

      const res = await call('get', `/outlets/${outlet.id}`)

      expect(bodyOf<OutletBody>(res).operatingHours).toEqual([
        { dayOfWeek: 1, isClosed: false, opensAt: '07:00', closesAt: '21:00' },
        { dayOfWeek: 7, isClosed: true, opensAt: null, closesAt: null },
      ])
      expect(bodyOf<OutletBody>(res).serviceAreas?.map((area) => area.name)).toEqual([
        'Aktif',
        'Nonaktif',
      ])
      expect((await call('get', `/outlets/${ID_NOT_FOUND}`)).status).toBe(404)
      expect((await call('get', '/outlets/not-a-uuid')).status).toBe(400)
    })
  })

  describe('update', () => {
    it('changes only the sent fields and audits their names', async () => {
      const outlet = await createOutlet(prisma, { name: 'Lama', slug: 'lama' })
      const { call, admin } = await as()

      const res = await call('patch', `/outlets/${outlet.id}`, {
        city: 'Surabaya',
        phone: '0812-3456-7890',
      })

      expect(bodyOf<OutletBody>(res)).toMatchObject({
        name: 'Lama',
        slug: 'lama',
        city: 'Surabaya',
        phone: '+6281234567890',
      })
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'UPDATE',
        entityId: outlet.id,
        metadata: { fields: ['city', 'phone'] },
      })
    })

    it("answers 409 for another outlet's slug, allows keeping its own, and 404 for a missing outlet", async () => {
      const first = await createOutlet(prisma, { slug: 'pertama' })
      await createOutlet(prisma, { slug: 'kedua' })
      const { call } = await as()

      expect((await call('patch', `/outlets/${first.id}`, { slug: 'kedua' })).status).toBe(409)
      expect(
        (await call('patch', `/outlets/${first.id}`, { slug: 'pertama', name: 'Baru' })).status,
      ).toBe(200)
      expect((await call('patch', `/outlets/${ID_NOT_FOUND}`, { name: 'Nama Baru' })).status).toBe(
        404,
      )
    })

    it('cannot change isPrimary, and cannot deactivate the primary outlet', async () => {
      const primary = await createOutlet(prisma, { isPrimary: true })
      const other = await createOutlet(prisma)
      const { call } = await as()

      expect((await call('patch', `/outlets/${other.id}`, { isPrimary: true })).status).toBe(400)
      const refused = await call('patch', `/outlets/${primary.id}`, { isActive: false })

      expect(refused.status).toBe(409)
      expect((await prisma.outlet.findUniqueOrThrow({ where: { id: primary.id } })).isActive).toBe(
        true,
      )
      expect(await prisma.outlet.count({ where: { isPrimary: true } })).toBe(1)
    })

    it('warns when the coordinates move outside Indonesia', async () => {
      const outlet = await createOutlet(prisma)
      const { call } = await as()

      const res = await call('patch', `/outlets/${outlet.id}`, { latitude: 51.5 })

      expect((res.body as { meta: { warnings: unknown[] } }).meta.warnings).toHaveLength(1)
    })
  })

  describe('delete', () => {
    it('deletes a non-primary outlet with its hours and service areas, keeping inquiries', async () => {
      const outlet = await createOutlet(prisma)
      await createOperatingHours(prisma, outlet.id, [{ dayOfWeek: 1 }])
      await createServiceArea(prisma, outlet.id)
      const inquiry = await prisma.inquiry.create({
        data: {
          name: 'Sari',
          phone: '+6281234567890',
          message: 'Halo, tanya',
          outletId: outlet.id,
        },
      })
      const { call, admin } = await as()

      const res = await call('delete', `/outlets/${outlet.id}`)

      expect(res.status).toBe(204)
      expect(await prisma.outlet.findUnique({ where: { id: outlet.id } })).toBeNull()
      expect(await prisma.operatingHour.count({ where: { outletId: outlet.id } })).toBe(0)
      expect(await prisma.serviceArea.count({ where: { outletId: outlet.id } })).toBe(0)
      expect(
        (await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })).outletId,
      ).toBeNull()
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({ adminUserId: admin.id, action: 'DELETE', entityId: outlet.id })
    })

    it('refuses to delete the primary outlet and answers 404 for a missing one', async () => {
      const primary = await createOutlet(prisma, { isPrimary: true })
      const { call } = await as()

      expect((await call('delete', `/outlets/${primary.id}`)).status).toBe(409)
      expect((await call('delete', `/outlets/${ID_NOT_FOUND}`)).status).toBe(404)
      expect(await prisma.outlet.findUnique({ where: { id: primary.id } })).not.toBeNull()
    })
  })

  describe('set-primary', () => {
    it('moves the primary flag so exactly one outlet is primary, and audits it', async () => {
      const old = await createOutlet(prisma, { isPrimary: true })
      const next = await createOutlet(prisma)
      const { call, admin } = await as()

      const res = await call('post', `/outlets/${next.id}/set-primary`)

      expect(res.status).toBe(200)
      expect(bodyOf<OutletBody>(res)).toMatchObject({ id: next.id, isPrimary: true })
      expect(
        (await prisma.outlet.findMany({ where: { isPrimary: true } })).map((row) => row.id),
      ).toEqual([next.id])
      expect((await prisma.outlet.findUniqueOrThrow({ where: { id: old.id } })).isPrimary).toBe(
        false,
      )
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({
        adminUserId: admin.id,
        entityId: next.id,
        metadata: { fields: ['isPrimary'] },
      })
    })

    it('is idempotent for the current primary and refuses an inactive or missing outlet', async () => {
      const primary = await createOutlet(prisma, { isPrimary: true })
      const inactive = await createOutlet(prisma, { isActive: false })
      const { call } = await as()

      expect((await call('post', `/outlets/${primary.id}/set-primary`)).status).toBe(200)
      expect(await prisma.auditLog.count()).toBe(0)
      expect((await call('post', `/outlets/${inactive.id}/set-primary`)).status).toBe(409)
      expect((await call('post', `/outlets/${ID_NOT_FOUND}/set-primary`)).status).toBe(404)
      expect(
        (await prisma.outlet.findMany({ where: { isPrimary: true } })).map((row) => row.id),
      ).toEqual([primary.id])
    })

    it('is atomic: a failing audit write leaves the old primary in place and no second primary', async () => {
      const old = await createOutlet(prisma, { isPrimary: true })
      const next = await createOutlet(prisma)
      const admin = await createAdmin(prisma, { role: 'OWNER' })
      const service = createOutletsAdminService({
        repository: createOutletsAdminRepository(prisma),
        audit: { record: () => Promise.reject(new Error('audit store down')) },
        transaction: runInTransaction,
        assertMediaExists,
      })

      await expect(
        service.setPrimary({ id: admin.id, ipHash: hashIp(IP) }, next.id),
      ).rejects.toThrowError('audit store down')

      expect(
        (await prisma.outlet.findMany({ where: { isPrimary: true } })).map((row) => row.id),
      ).toEqual([old.id])
    })
  })

  describe('operating hours', () => {
    it('replaces all seven days and reads them back as HH:mm', async () => {
      const outlet = await createOutlet(prisma)
      await createOperatingHours(prisma, outlet.id, [
        { dayOfWeek: 1, opensAtMinute: 60, closesAtMinute: 120 },
      ])
      const { call, admin } = await as()

      const res = await call('put', `/outlets/${outlet.id}/operating-hours`, {
        hours: week((day) =>
          day === 7
            ? { isClosed: true, opensAt: undefined, closesAt: undefined }
            : day === 6
              ? { opensAt: '08:30', closesAt: '17:00' }
              : {},
        ),
      })

      expect(res.status).toBe(200)
      const hours = bodyOf<OutletBody>(res).operatingHours
      expect(hours).toHaveLength(7)
      expect(hours?.[0]).toEqual({
        dayOfWeek: 1,
        isClosed: false,
        opensAt: '07:00',
        closesAt: '21:00',
      })
      expect(hours?.[5]).toEqual({
        dayOfWeek: 6,
        isClosed: false,
        opensAt: '08:30',
        closesAt: '17:00',
      })
      expect(hours?.[6]).toEqual({ dayOfWeek: 7, isClosed: true, opensAt: null, closesAt: null })
      expect(await prisma.operatingHour.count({ where: { outletId: outlet.id } })).toBe(7)
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({
        adminUserId: admin.id,
        entityId: outlet.id,
        metadata: { fields: ['operatingHours'] },
      })
    })

    it.each([
      ['six days', { hours: week().slice(0, 6) }],
      ['a repeated day', { hours: week((day) => (day === 7 ? { dayOfWeek: 1 } : {})) }],
      [
        'closing before opening',
        { hours: week((day) => (day === 2 ? { opensAt: '21:00', closesAt: '07:00' } : {})) },
      ],
      ['24:00', { hours: week(() => ({ closesAt: '24:00' })) }],
      ['a closed day with times', { hours: week((day) => (day === 7 ? { isClosed: true } : {})) }],
      ['a bare array', week()],
    ])('rejects %s and keeps the existing hours', async (_case, body) => {
      const outlet = await createOutlet(prisma)
      await createOperatingHours(prisma, outlet.id, [
        { dayOfWeek: 1, opensAtMinute: 420, closesAtMinute: 1260 },
      ])
      const { call } = await as()

      const res = await call('put', `/outlets/${outlet.id}/operating-hours`, body)

      expect(res.status).toBe(400)
      expect(await prisma.operatingHour.count({ where: { outletId: outlet.id } })).toBe(1)
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it('answers 404 for a missing outlet', async () => {
      const { call } = await as()

      expect(
        (await call('put', `/outlets/${ID_NOT_FOUND}/operating-hours`, { hours: week() })).status,
      ).toBe(404)
    })
  })

  describe('reorder', () => {
    it('applies the given order, answers 204, and audits the count', async () => {
      const a = await createOutlet(prisma, { slug: 'a', sortOrder: 1 })
      const b = await createOutlet(prisma, { slug: 'b', sortOrder: 2 })
      const c = await createOutlet(prisma, { slug: 'c', sortOrder: 3 })
      const { call } = await as()

      const res = await call('patch', '/outlets/reorder', { ids: [c.id, a.id, b.id] })

      expect(res.status).toBe(204)
      const order = (await prisma.outlet.findMany({ orderBy: { sortOrder: 'asc' } })).map(
        (row) => row.id,
      )
      expect(order).toEqual([c.id, a.id, b.id])
      const [log] = await prisma.auditLog.findMany()
      expect(log?.metadata).toEqual({ fields: ['sortOrder'], count: 3 })
    })

    it('refuses unknown ids and duplicates, changing nothing', async () => {
      const a = await createOutlet(prisma, { slug: 'a', sortOrder: 1 })
      const b = await createOutlet(prisma, { slug: 'b', sortOrder: 2 })
      const { call } = await as()

      expect((await call('patch', '/outlets/reorder', { ids: [b.id, ID_NOT_FOUND] })).status).toBe(
        400,
      )
      expect((await call('patch', '/outlets/reorder', { ids: [a.id, a.id] })).status).toBe(400)
      expect((await call('patch', '/outlets/reorder', { ids: [] })).status).toBe(400)

      const order = (await prisma.outlet.findMany({ orderBy: { sortOrder: 'asc' } })).map(
        (row) => row.id,
      )
      expect(order).toEqual([a.id, b.id])
    })
  })

  describe('service areas', () => {
    it('creates, lists (inactive too), updates, and deletes areas, with audit rows', async () => {
      const outlet = await createOutlet(prisma)
      const { call, admin } = await as('EDITOR')

      const created = await call('post', `/outlets/${outlet.id}/service-areas`, {
        name: '  Kelurahan   A ',
        deliveryFee: 5000,
        freeDeliveryMinOrder: 50000,
      })
      const areaId = bodyOf<{ id: string }>(created).id
      await call('post', `/outlets/${outlet.id}/service-areas`, {
        name: 'Kelurahan B',
        isActive: false,
      })
      const updated = await call('patch', `/service-areas/${areaId}`, {
        deliveryFee: 0,
        freeDeliveryMinOrder: null,
      })
      const list = await call('get', `/outlets/${outlet.id}/service-areas`)
      const removed = await call('delete', `/service-areas/${areaId}`)

      expect(created.status).toBe(201)
      expect(
        bodyOf<{ name: string; deliveryFee: number; sortOrder: number }>(created),
      ).toMatchObject({
        name: 'Kelurahan A',
        deliveryFee: 5000,
        sortOrder: 1,
      })
      expect(
        bodyOf<{ deliveryFee: number; freeDeliveryMinOrder: number | null }>(updated),
      ).toMatchObject({
        deliveryFee: 0,
        freeDeliveryMinOrder: null,
      })
      expect(bodyOf<{ name: string }[]>(list).map((area) => area.name)).toEqual([
        'Kelurahan A',
        'Kelurahan B',
      ])
      expect(removed.status).toBe(204)
      expect(await prisma.serviceArea.count({ where: { outletId: outlet.id } })).toBe(1)
      const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'asc' } })
      expect(logs.map((log) => [log.action, log.entityType, log.adminUserId])).toEqual([
        ['CREATE', 'service_area', admin.id],
        ['CREATE', 'service_area', admin.id],
        ['UPDATE', 'service_area', admin.id],
        ['DELETE', 'service_area', admin.id],
      ])
    })

    it('answers 409 for a duplicate name in one outlet but allows it in another', async () => {
      const first = await createOutlet(prisma, { slug: 'a' })
      const second = await createOutlet(prisma, { slug: 'b' })
      await createServiceArea(prisma, first.id, { name: 'Kelurahan A' })
      const { call } = await as()

      const duplicate = await call('post', `/outlets/${first.id}/service-areas`, {
        name: 'Kelurahan A',
      })
      const otherOutlet = await call('post', `/outlets/${second.id}/service-areas`, {
        name: 'Kelurahan A',
      })

      expect(duplicate.status).toBe(409)
      expect(otherOutlet.status).toBe(201)
    })

    it.each([
      ['a negative fee', { name: 'Area', deliveryFee: -1 }],
      ['a fractional fee', { name: 'Area', deliveryFee: 1.5 }],
      ['a one-character name', { name: 'A' }],
    ])('rejects %s', async (_case, body) => {
      const outlet = await createOutlet(prisma)
      const { call } = await as()

      expect((await call('post', `/outlets/${outlet.id}/service-areas`, body)).status).toBe(400)
      expect(await prisma.serviceArea.count()).toBe(0)
    })

    it('answers 404 for missing outlets and areas', async () => {
      const { call } = await as()

      expect((await call('get', `/outlets/${ID_NOT_FOUND}/service-areas`)).status).toBe(404)
      expect(
        (await call('post', `/outlets/${ID_NOT_FOUND}/service-areas`, { name: 'Area' })).status,
      ).toBe(404)
      expect(
        (await call('patch', `/service-areas/${ID_NOT_FOUND}`, { deliveryFee: 1 })).status,
      ).toBe(404)
      expect((await call('delete', `/service-areas/${ID_NOT_FOUND}`)).status).toBe(404)
    })

    it('reorders within one outlet and refuses an area of another outlet', async () => {
      const outlet = await createOutlet(prisma, { slug: 'a' })
      const other = await createOutlet(prisma, { slug: 'b' })
      const a = await createServiceArea(prisma, outlet.id, { name: 'A', sortOrder: 1 })
      const b = await createServiceArea(prisma, outlet.id, { name: 'B', sortOrder: 2 })
      const foreign = await createServiceArea(prisma, other.id, { name: 'Foreign', sortOrder: 1 })
      const { call } = await as('EDITOR')

      const ok = await call('patch', `/outlets/${outlet.id}/service-areas/reorder`, {
        ids: [b.id, a.id],
      })
      const refused = await call('patch', `/outlets/${outlet.id}/service-areas/reorder`, {
        ids: [a.id, foreign.id],
      })

      expect(ok.status).toBe(204)
      expect(refused.status).toBe(400)
      const order = (
        await prisma.serviceArea.findMany({
          where: { outletId: outlet.id },
          orderBy: { sortOrder: 'asc' },
        })
      ).map((row) => row.id)
      expect(order).toEqual([b.id, a.id])
      expect(
        (await prisma.serviceArea.findUniqueOrThrow({ where: { id: foreign.id } })).sortOrder,
      ).toBe(1)
    })
  })

  describe('what visitors see after an admin change', () => {
    it('shows edits, the new primary, hours, and hides deactivated outlets and areas', async () => {
      await createBusinessProfile(prisma)
      const { call, app } = await as()
      const created = await call('post', '/outlets', {
        ...newOutlet,
        name: 'Jesi Pusat',
        slug: 'pusat',
      })
      const pusat = bodyOf<OutletBody>(created)
      const second = bodyOf<OutletBody>(
        await call('post', '/outlets', { ...newOutlet, name: 'Jesi Cabang', slug: 'cabang' }),
      )
      await call('put', `/outlets/${pusat.id}/operating-hours`, {
        hours: week((day) =>
          day === 7 ? { isClosed: true, opensAt: undefined, closesAt: undefined } : {},
        ),
      })
      const area = bodyOf<{ id: string }>(
        await call('post', `/outlets/${pusat.id}/service-areas`, { name: 'Kelurahan A' }),
      )
      await call('post', `/outlets/${pusat.id}/service-areas`, { name: 'Kelurahan B' })

      const beforeSite = await request(app).get('/api/v1/site')
      await call('patch', `/service-areas/${area.id}`, { isActive: false })
      const detail = await request(app).get('/api/v1/outlets/pusat')
      await call('post', `/outlets/${second.id}/set-primary`)
      const afterSite = await request(app).get('/api/v1/site')
      await call('patch', `/outlets/${pusat.id}`, { isActive: false })
      const list = await request(app).get('/api/v1/outlets')
      const gone = await request(app).get('/api/v1/outlets/pusat')

      expect(
        bodyOf<{ primaryOutlet: { slug: string; operatingHours: unknown[] } }>(beforeSite)
          .primaryOutlet,
      ).toMatchObject({ slug: 'pusat' })
      expect(
        bodyOf<{ primaryOutlet: { operatingHours: unknown[] } }>(beforeSite).primaryOutlet
          .operatingHours,
      ).toHaveLength(7)
      expect(
        bodyOf<{ serviceAreas: { name: string }[] }>(detail).serviceAreas.map(
          (entry) => entry.name,
        ),
      ).toEqual(['Kelurahan B'])
      expect(bodyOf<{ primaryOutlet: { slug: string } }>(afterSite).primaryOutlet.slug).toBe(
        'cabang',
      )
      expect(bodyOf<{ slug: string }[]>(list).map((entry) => entry.slug)).toEqual(['cabang'])
      expect(gone.status).toBe(404)
    })
  })
})
