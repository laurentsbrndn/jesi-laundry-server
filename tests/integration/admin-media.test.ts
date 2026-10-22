import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { runInTransaction } from '../../src/core/db/transaction.js'
import { hashIp } from '../../src/core/security/hash.js'
import { logger } from '../../src/core/logger.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createMediaRepository } from '../../src/modules/media/media.repository.js'
import { createMediaService } from '../../src/modules/media/media.service.js'
import { createMediaAdminRouter } from '../../src/modules/media/index.js'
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
  FAKE_FOLDER,
  FAKE_SECRET,
  createFakeStorage,
  storedResource,
} from '../helpers/fake-storage.js'
import {
  createBusinessProfile,
  createCategory,
  createMedia,
  createOutlet,
  createService,
  createTestimonial,
} from '../factories/index.js'

const IP = '203.0.113.7'
const ID_NOT_FOUND = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

interface MediaBody {
  id: string
  publicId: string
  url: string
  width: number
  height: number
  format: string
  bytes: number
  altText: string | null
  usageCount: number
  uploadedBy: { id: string; name: string } | null
}

describe.skipIf(!hasTestDatabase)('admin media API (Neon test branch)', () => {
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

  /** The real app and database with a fake Cloudinary; the caller is signed in with `role`. */
  async function setup(
    options: {
      role?: 'OWNER' | 'EDITOR'
      assets?: Parameters<typeof createFakeStorage>[0]
      deleteFails?: boolean
      unconfigured?: boolean
    } = {},
  ) {
    const fake = createFakeStorage(options.assets ?? [], { deleteFails: options.deleteFails })
    const admin = await createAdmin(prisma, { role: options.role ?? 'EDITOR', name: 'Siti' })
    const { cookie } = await createSessionRow(prisma, admin.id)
    const { app } = createAdminTestApp({
      mediaAdminRouter: createMediaAdminRouter({
        storage: options.unconfigured === true ? null : fake.storage,
      }),
    })
    const call = (method: 'get' | 'post' | 'patch' | 'delete', path: string, body?: unknown) => {
      const req = request(app)
        [method](`/api/v1/admin${path}`)
        .set('Cookie', cookie)
        .set('X-Real-IP', IP)
      return method === 'get' ? req : req.set('Origin', ALLOWED_ORIGIN).send(body as object)
    }
    return { fake, admin, app, cookie, call }
  }

  const noSecrets = (body: unknown) => {
    const keys = collectKeys(body)
    for (const key of SECRET_KEYS) expect(keys.has(key), key).toBe(false)
    expect(JSON.stringify(body)).not.toContain(FAKE_SECRET)
  }

  describe('access control', () => {
    it('answers 401 without a session on every endpoint', async () => {
      const { app } = await setup()
      const anonymous = (req: request.Test) => req.set('Origin', ALLOWED_ORIGIN)
      const base = '/api/v1/admin/media'

      const responses = await Promise.all([
        request(app).get(base),
        anonymous(request(app).post(`${base}/sign`)),
        anonymous(
          request(app)
            .post(base)
            .send({ publicId: `${FAKE_FOLDER}/x` }),
        ),
        anonymous(request(app).patch(`${base}/${ID_NOT_FOUND}`).send({ altText: 'x' })),
        anonymous(request(app).delete(`${base}/${ID_NOT_FOUND}`)),
      ])

      for (const res of responses) expect(res.status).toBe(401)
    })

    it.each(['OWNER', 'EDITOR'] as const)('lets an %s sign an upload', async (role) => {
      const { call } = await setup({ role })

      expect((await call('post', '/media/sign')).status).toBe(200)
    })

    it('requires an allowed Origin for every write', async () => {
      const { app, cookie } = await setup({ assets: [storedResource()] })
      const asEditor = (req: request.Test) => req.set('Cookie', cookie)
      const base = '/api/v1/admin/media'

      const responses = await Promise.all([
        asEditor(request(app).post(`${base}/sign`)),
        asEditor(
          request(app)
            .post(base)
            .send({ publicId: `${FAKE_FOLDER}/abc123` }),
        ),
        asEditor(request(app).patch(`${base}/${ID_NOT_FOUND}`).send({ altText: 'x' })),
        asEditor(request(app).delete(`${base}/${ID_NOT_FOUND}`)),
      ])

      for (const res of responses) expect(res.status).toBe(403)
      expect(await prisma.mediaAsset.count()).toBe(0)
    })
  })

  describe('POST /media/sign', () => {
    it('returns the upload signature in the documented shape, never cached, with no secret', async () => {
      const { call, fake } = await setup()

      const res = await call('post', '/media/sign')

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe('no-store')
      expect(res.body).toEqual({
        data: {
          cloudName: 'fake-cloud',
          apiKey: '000000000000000',
          timestamp: 1_700_000_000,
          signature: 'fake-signature',
          folder: FAKE_FOLDER,
        },
      })
      expect(fake.signUpload).toHaveBeenCalledOnce()
      noSecrets(res.body)
    })

    it('answers a clear error when Cloudinary is not configured', async () => {
      const { call } = await setup({ unconfigured: true })

      const res = await call('post', '/media/sign')

      expect(res.status).toBe(500)
      expect(res.body).toMatchObject({
        error: { code: 'INTERNAL_ERROR', message: 'Media storage is not configured' },
      })
    })
  })

  describe('POST /media (register)', () => {
    const PUBLIC_ID = `${FAKE_FOLDER}/abc123`

    it('stores what Cloudinary reports, ignores what the client claims, and audits it', async () => {
      const { call, admin } = await setup({
        assets: [storedResource({ width: 640, height: 480, bytes: 2000 })],
      })

      const res = await call('post', '/media', {
        publicId: PUBLIC_ID,
        altText: '  Toko   depan ',
        url: 'https://evil.example/x.jpg',
        width: 1,
        height: 1,
        bytes: 1,
        format: 'png',
        uploadedById: ID_NOT_FOUND,
      })

      expect(res.status).toBe(201)
      expect((res.body as { data: MediaBody }).data).toMatchObject({
        publicId: PUBLIC_ID,
        url: `https://res.cloudinary.com/fake-cloud/image/upload/v1/${PUBLIC_ID}.jpg`,
        width: 640,
        height: 480,
        format: 'jpg',
        bytes: 2000,
        altText: 'Toko depan',
        usageCount: 0,
        uploadedBy: { id: admin.id, name: 'Siti' },
      })
      noSecrets(res.body)
      const stored = await prisma.mediaAsset.findUniqueOrThrow({ where: { publicId: PUBLIC_ID } })
      expect(stored).toMatchObject({
        width: 640,
        height: 480,
        bytes: 2000,
        format: 'jpg',
        uploadedById: admin.id,
      })
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'CREATE',
        entityType: 'media_asset',
        entityId: stored.id,
        metadata: { publicId: PUBLIC_ID, format: 'jpg', bytes: 2000 },
        ipHash: hashIp(IP),
      })
    })

    it('refuses a public id outside the upload folder without contacting Cloudinary', async () => {
      const { call, fake } = await setup({
        assets: [storedResource({ publicId: 'someone-elses/photo' })],
      })

      for (const publicId of ['someone-elses/photo', `${FAKE_FOLDER}/../x`, FAKE_FOLDER, 'photo']) {
        const res = await call('post', '/media', { publicId })

        expect(res.status, publicId).toBe(400)
        expect((res.body as { error: { code: string } }).error.code).toBe('VALIDATION_ERROR')
      }
      expect(fake.getResource).not.toHaveBeenCalled()
      expect(fake.deleteResource).not.toHaveBeenCalled()
      expect(await prisma.mediaAsset.count()).toBe(0)
    })

    it('answers 400 for an asset Cloudinary does not know', async () => {
      const { call, fake } = await setup()

      const res = await call('post', '/media', { publicId: `${FAKE_FOLDER}/nothing` })

      expect(res.status).toBe(400)
      expect((res.body as { error: { details: { path: string }[] } }).error.details[0]?.path).toBe(
        'body.publicId',
      )
      expect(fake.deleteResource).not.toHaveBeenCalled()
    })

    it.each([
      ['a gif', { format: 'gif' }],
      ['a pdf', { format: 'pdf' }],
      ['an image over 5 MiB', { bytes: 5 * 1024 * 1024 + 1 }],
      ['a video', { resourceType: 'video' }],
    ])(
      'rejects %s, stores nothing, and removes the upload from Cloudinary',
      async (_case, override) => {
        const { call, fake } = await setup({ assets: [storedResource(override)] })

        const res = await call('post', '/media', { publicId: PUBLIC_ID })

        expect(res.status).toBe(400)
        expect(fake.deleteResource).toHaveBeenCalledExactlyOnceWith(PUBLIC_ID)
        expect(fake.existing.has(PUBLIC_ID)).toBe(false)
        expect(await prisma.mediaAsset.count()).toBe(0)
        expect(await prisma.auditLog.count()).toBe(0)
      },
    )

    it.each(['jpg', 'png', 'webp', 'avif'])('accepts the %s format', async (format) => {
      const { call } = await setup({ assets: [storedResource({ format })] })

      expect((await call('post', '/media', { publicId: PUBLIC_ID })).status).toBe(201)
    })

    it('answers 409 for an asset that is already registered', async () => {
      const { call, fake } = await setup({ assets: [storedResource()] })
      await call('post', '/media', { publicId: PUBLIC_ID })
      fake.getResource.mockClear()

      const again = await call('post', '/media', { publicId: PUBLIC_ID })

      expect(again.status).toBe(409)
      expect(fake.getResource).not.toHaveBeenCalled()
      expect(await prisma.mediaAsset.count()).toBe(1)
    })

    it('answers a clear error when Cloudinary is not configured', async () => {
      const { call } = await setup({ unconfigured: true })

      const res = await call('post', '/media', { publicId: PUBLIC_ID })

      expect(res.status).toBe(500)
      expect((res.body as { error: { message: string } }).error.message).toBe(
        'Media storage is not configured',
      )
    })

    it.each([{}, { publicId: 123 }, { publicId: PUBLIC_ID, altText: 'x'.repeat(201) }])(
      'rejects the body %j',
      async (body) => {
        const { call } = await setup({ assets: [storedResource()] })

        expect((await call('post', '/media', body)).status).toBe(400)
      },
    )
  })

  describe('GET /media', () => {
    it('lists newest first with usage counts and the uploader, and searches by id or alt text', async () => {
      const { call, admin } = await setup()
      const older = await createMedia(prisma, { publicId: `${FAKE_FOLDER}/toko-depan` })
      const newer = await createMedia(prisma, { publicId: `${FAKE_FOLDER}/produk-1` })
      await prisma.mediaAsset.update({
        where: { id: newer.id },
        data: { altText: 'Mesin cuci', uploadedById: admin.id },
      })
      const category = await createCategory(prisma)
      await createService(prisma, category.id, { imageId: newer.id })
      await createBusinessProfile(prisma, { logoId: newer.id })

      const all = await call('get', '/media')
      const byId = await call('get', '/media?q=TOKO')
      const byAlt = await call('get', '/media?q=mesin')

      const items = (all.body as { data: MediaBody[] }).data
      expect(items.map((item) => item.id)).toEqual([newer.id, older.id])
      expect(items[0]).toMatchObject({
        usageCount: 2,
        altText: 'Mesin cuci',
        uploadedBy: { id: admin.id, name: 'Siti' },
      })
      expect(items[1]).toMatchObject({ usageCount: 0, uploadedBy: null })
      expect((all.body as { meta: unknown }).meta).toEqual({
        page: 1,
        pageSize: 20,
        total: 2,
        totalPages: 1,
      })
      expect((byId.body as { data: MediaBody[] }).data.map((item) => item.id)).toEqual([older.id])
      expect((byAlt.body as { data: MediaBody[] }).data.map((item) => item.id)).toEqual([newer.id])
      noSecrets(all.body)
    })

    it('paginates and rejects bad queries', async () => {
      const { call } = await setup()
      for (let i = 0; i < 3; i += 1) await createMedia(prisma)

      const page = await call('get', '/media?pageSize=2&page=2')

      expect((page.body as { data: MediaBody[] }).data).toHaveLength(1)
      expect((page.body as { meta: unknown }).meta).toEqual({
        page: 2,
        pageSize: 2,
        total: 3,
        totalPages: 2,
      })
      expect((await call('get', '/media?pageSize=101')).status).toBe(400)
    })
  })

  describe('PATCH /media/:id', () => {
    it('sets and clears the alt text and audits the field name', async () => {
      const { call, admin } = await setup()
      const media = await createMedia(prisma)

      const set = await call('patch', `/media/${media.id}`, { altText: '  Foto   baru ' })
      const cleared = await call('patch', `/media/${media.id}`, { altText: null })

      expect((set.body as { data: MediaBody }).data.altText).toBe('Foto baru')
      expect((cleared.body as { data: MediaBody }).data.altText).toBeNull()
      const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'asc' } })
      expect(logs.map((log) => log.metadata)).toEqual([
        { fields: ['altText'] },
        { fields: ['altText'] },
      ])
      expect(JSON.stringify(logs)).not.toContain('Foto baru')
      expect(logs[0]).toMatchObject({ adminUserId: admin.id, action: 'UPDATE', entityId: media.id })
    })

    it('ignores other fields, answers 404 for a missing asset, and rejects a bad body', async () => {
      const { call } = await setup()
      const media = await createMedia(prisma)

      await call('patch', `/media/${media.id}`, {
        altText: 'ok',
        url: 'https://evil.example/x.jpg',
        publicId: 'x',
      })

      const stored = await prisma.mediaAsset.findUniqueOrThrow({ where: { id: media.id } })
      expect(stored.url).toBe(media.url)
      expect(stored.publicId).toBe(media.publicId)
      expect((await call('patch', `/media/${ID_NOT_FOUND}`, { altText: 'x' })).status).toBe(404)
      expect((await call('patch', `/media/${media.id}`, {})).status).toBe(400)
      expect((await call('patch', '/media/not-a-uuid', { altText: 'x' })).status).toBe(400)
    })
  })

  describe('DELETE /media/:id', () => {
    it('deletes an unused asset: row, audit, and the file on Cloudinary', async () => {
      const publicId = `${FAKE_FOLDER}/to-delete`
      const { call, fake, admin } = await setup({ assets: [storedResource({ publicId })] })
      const media = await createMedia(prisma, { publicId })

      const res = await call('delete', `/media/${media.id}`)

      expect(res.status).toBe(204)
      expect(await prisma.mediaAsset.findUnique({ where: { id: media.id } })).toBeNull()
      expect(fake.deleteResource).toHaveBeenCalledExactlyOnceWith(publicId)
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'DELETE',
        entityType: 'media_asset',
        entityId: media.id,
        metadata: { publicId },
      })
    })

    it('answers 404 for a missing asset', async () => {
      const { call, fake } = await setup()

      expect((await call('delete', `/media/${ID_NOT_FOUND}`)).status).toBe(404)
      expect(fake.deleteResource).not.toHaveBeenCalled()
    })

    describe('refuses with 409 and lists the usages', () => {
      const cases: [
        string,
        string,
        (prisma: PrismaClient, mediaId: string) => Promise<{ id: string; name: string }>,
      ][] = [
        [
          'business_logo',
          'the business logo',
          async (db, mediaId) => {
            await createBusinessProfile(db, { logoId: mediaId, name: 'Jesi Laundry' })
            return { id: '1', name: 'Jesi Laundry' }
          },
        ],
        [
          'business_og_image',
          'the business OG image',
          async (db, mediaId) => {
            await createBusinessProfile(db, { ogImageId: mediaId, name: 'Jesi Laundry' })
            return { id: '1', name: 'Jesi Laundry' }
          },
        ],
        [
          'outlet_photo',
          'an outlet photo',
          async (db, mediaId) => {
            const outlet = await createOutlet(db, { name: 'Outlet Pusat' })
            await db.outlet.update({ where: { id: outlet.id }, data: { photoId: mediaId } })
            return { id: outlet.id, name: 'Outlet Pusat' }
          },
        ],
        [
          'service_image',
          'a service image',
          async (db, mediaId) => {
            const category = await createCategory(db)
            const service = await createService(db, category.id, {
              name: 'Cuci Setrika',
              imageId: mediaId,
            })
            return { id: service.id, name: 'Cuci Setrika' }
          },
        ],
        [
          'testimonial_avatar',
          'a testimonial avatar',
          async (db, mediaId) => {
            const testimonial = await createTestimonial(db, { customerName: 'Sari' })
            await db.testimonial.update({
              where: { id: testimonial.id },
              data: { avatarId: mediaId },
            })
            return { id: testimonial.id, name: 'Sari' }
          },
        ],
        [
          'gallery_item',
          'a gallery item',
          async (db, mediaId) => {
            const item = await db.galleryItem.create({
              data: { mediaId, translations: { create: [{ locale: 'id', caption: 'Foto toko' }] } },
            })
            return { id: item.id, name: 'Foto toko' }
          },
        ],
        [
          'promotion_image',
          'a promotion image',
          async (db, mediaId) => {
            const promotion = await db.promotion.create({
              data: {
                slug: 'diskon',
                translations: { create: [{ locale: 'id', title: 'Diskon' }] },
                imageId: mediaId,
                startsAt: new Date(),
                endsAt: new Date(Date.now() + 86_400_000),
              },
            })
            return { id: promotion.id, name: 'Diskon' }
          },
        ],
        [
          'article_cover',
          'an article cover',
          async (db, mediaId) => {
            const article = await db.article.create({
              data: { title: 'Tips Cuci', slug: 'tips-cuci', content: 'isi', coverId: mediaId },
            })
            return { id: article.id, name: 'Tips Cuci' }
          },
        ],
      ]

      it.each(cases)('when it is used as %s (%s)', async (type, _label, attach) => {
        const publicId = `${FAKE_FOLDER}/in-use`
        const { call, fake } = await setup({ assets: [storedResource({ publicId })] })
        const media = await createMedia(prisma, { publicId })
        const user = await attach(prisma, media.id)

        const res = await call('delete', `/media/${media.id}`)

        expect(res.status).toBe(409)
        expect(res.body).toMatchObject({
          error: {
            code: 'CONFLICT',
            message: 'This media is still in use',
            details: [{ type, id: user.id, name: user.name }],
          },
        })
        expect(await prisma.mediaAsset.findUnique({ where: { id: media.id } })).not.toBeNull()
        expect(fake.deleteResource).not.toHaveBeenCalled()
        expect(await prisma.auditLog.count()).toBe(0)
      })
    })

    it('lists several kinds of usage together and caps the list at 50', async () => {
      const { call } = await setup()
      const media = await createMedia(prisma)
      await prisma.galleryItem.createMany({
        data: Array.from({ length: 55 }, () => ({ mediaId: media.id })),
      })
      await createBusinessProfile(prisma, { logoId: media.id })

      const res = await call('delete', `/media/${media.id}`)

      const details = (res.body as { error: { details: { type: string }[] } }).error.details
      expect(res.status).toBe(409)
      expect(details).toHaveLength(50)
      expect(details[0]?.type).toBe('business_logo')
    })

    it('still answers 204 when the Cloudinary delete fails after the row is gone', async () => {
      const publicId = `${FAKE_FOLDER}/orphan`
      const { call, fake } = await setup({
        assets: [storedResource({ publicId })],
        deleteFails: true,
      })
      const media = await createMedia(prisma, { publicId })

      const res = await call('delete', `/media/${media.id}`)

      expect(res.status).toBe(204)
      expect(fake.deleteResource).toHaveBeenCalledOnce()
      expect(await prisma.mediaAsset.findUnique({ where: { id: media.id } })).toBeNull()
    })

    it('deletes the row even when Cloudinary is not configured', async () => {
      const { call } = await setup({ unconfigured: true })
      const media = await createMedia(prisma)

      expect((await call('delete', `/media/${media.id}`)).status).toBe(204)
      expect(await prisma.mediaAsset.findUnique({ where: { id: media.id } })).toBeNull()
    })

    it('keeps the row and never touches Cloudinary when the audit row cannot be written', async () => {
      const fake = createFakeStorage()
      const admin = await createAdmin(prisma, { role: 'OWNER' })
      const media = await createMedia(prisma)
      const service = createMediaService({
        repository: createMediaRepository(prisma),
        storage: fake.storage,
        audit: { record: () => Promise.reject(new Error('audit store down')) },
        transaction: runInTransaction,
        logger,
      })

      await expect(
        service.remove({ id: admin.id, ipHash: hashIp(IP) }, media.id),
      ).rejects.toThrowError('audit store down')

      expect(await prisma.mediaAsset.findUnique({ where: { id: media.id } })).not.toBeNull()
      expect(fake.deleteResource).not.toHaveBeenCalled()
    })
  })

  it('the Restrict link from the gallery is also enforced by the database', async () => {
    const media = await createMedia(prisma)
    await prisma.galleryItem.create({ data: { mediaId: media.id } })

    await expect(prisma.mediaAsset.delete({ where: { id: media.id } })).rejects.toMatchObject({
      code: 'P2003',
    })
  })
})
