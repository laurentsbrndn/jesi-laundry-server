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
import {
  createBusinessProfile,
  createGalleryItem,
  createMedia,
  createOutlet,
} from '../factories/index.js'

const IP = '203.0.113.7'
const MISSING = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

interface ItemBody {
  id: string
  mediaId: string
  translations: Record<string, { caption: string | null }>
  isPublished: boolean
  sortOrder: number
  media: { url: string } | null
}

describe.skipIf(!hasTestDatabase)('admin gallery API (Neon test branch)', () => {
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
      return method === 'get' ? req : req.set('Origin', ALLOWED_ORIGIN).send(body as object)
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
  void metaOf

  it('lets OWNER and EDITOR in, and answers 401 and 403 otherwise', async () => {
    for (const role of ['OWNER', 'EDITOR'] as const) {
      const media = await createMedia(prisma)
      const { call } = await as(role)
      expect((await call('post', '/gallery', { mediaId: media.id })).status, role).toBe(201)
      expect((await call('get', '/gallery')).status).toBe(200)
    }
    const media = await createMedia(prisma)
    const { app, cookie } = await as()
    expect((await request(app).get('/api/v1/admin/gallery')).status).toBe(401)
    expect(
      (
        await request(app)
          .post('/api/v1/admin/gallery')
          .set('Cookie', cookie)
          .send({ mediaId: media.id })
      ).status,
    ).toBe(403)
    expect(await prisma.galleryItem.count()).toBe(2)
  })

  it('adds an item last with its image, and audits field names only', async () => {
    const existing = await createMedia(prisma)
    await createGalleryItem(prisma, existing.id, { sortOrder: 3 })
    const media = await createMedia(prisma)
    const { call, admin } = await as()

    const res = await call('post', '/gallery', {
      mediaId: media.id,
      translations: { id: { caption: '  Mesin   cuci baru ' } },
    })

    expect(res.status).toBe(201)
    expect(bodyOf<ItemBody>(res)).toMatchObject({
      mediaId: media.id,
      translations: { id: { caption: 'Mesin cuci baru' } },
      isPublished: true,
      sortOrder: 4,
    })
    expect(bodyOf<ItemBody>(res).media?.url).toBe(media.url)
    noSecrets(res.body)
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'CREATE' } })
    expect(log).toMatchObject({
      adminUserId: admin.id,
      entityType: 'gallery_item',
      ipHash: hashIp(IP),
    })
    expect(JSON.stringify(log)).not.toContain('Mesin')
  })

  it('answers 400 on mediaId for a missing media, 409 for a media already in the gallery', async () => {
    const media = await createMedia(prisma)
    const { call } = await as()

    const missing = await call('post', '/gallery', { mediaId: MISSING })
    const first = await call('post', '/gallery', { mediaId: media.id })
    const again = await call('post', '/gallery', {
      mediaId: media.id,
      translations: { id: { caption: 'Lagi' } },
    })

    expect(missing.status).toBe(400)
    expect(
      (missing.body as { error: { details: { path: string }[] } }).error.details[0]?.path,
    ).toBe('body.mediaId')
    expect(first.status).toBe(201)
    expect(again.status).toBe(409)
    expect(await prisma.galleryItem.count()).toBe(1)
  })

  it.each([
    ['no media id', {}],
    ['a non-UUID media id', { mediaId: 'abc' }],
    ['a too long caption', { translations: { id: { caption: 'x'.repeat(201) } } }],
    ['captions without the default language', { translations: { en: { caption: 'Shop' } } }],
  ])('rejects %s', async (_case, body) => {
    const media = await createMedia(prisma)
    const { call } = await as()

    const payload =
      'mediaId' in body || Object.keys(body).length === 0 ? body : { mediaId: media.id, ...body }
    expect((await call('post', '/gallery', payload)).status).toBe(400)
    expect(await prisma.galleryItem.count()).toBe(0)
  })

  it('lists in order with the published filter and pagination', async () => {
    const [m1, m2, m3] = await Promise.all([
      createMedia(prisma),
      createMedia(prisma),
      createMedia(prisma),
    ])
    await createGalleryItem(prisma, m1.id, { caption: 'Satu', sortOrder: 1 })
    await createGalleryItem(prisma, m2.id, { caption: 'Dua', sortOrder: 2, isPublished: false })
    await createGalleryItem(prisma, m3.id, { caption: 'Tiga', sortOrder: 3 })
    const { call } = await as()
    const captions = (res: { body: unknown }) =>
      bodyOf<ItemBody[]>(res).map((item) => item.translations.id?.caption)

    expect(captions(await call('get', '/gallery'))).toEqual(['Satu', 'Dua', 'Tiga'])
    expect(captions(await call('get', '/gallery?isPublished=false'))).toEqual(['Dua'])
    expect(captions(await call('get', '/gallery?pageSize=2&page=2'))).toEqual(['Tiga'])
  })

  it('updates the caption and publication but never the image', async () => {
    const media = await createMedia(prisma)
    const other = await createMedia(prisma)
    const item = await createGalleryItem(prisma, media.id, { caption: 'Lama' })
    const { call } = await as()

    const updated = await call('patch', `/gallery/${item.id}`, {
      translations: { id: { caption: null } },
      isPublished: false,
    })
    const swap = await call('patch', `/gallery/${item.id}`, { mediaId: other.id })

    expect(bodyOf<ItemBody>(updated)).toMatchObject({
      translations: { id: { caption: null } },
      isPublished: false,
      mediaId: media.id,
    })
    expect(swap.status).toBe(400)
    expect((await prisma.galleryItem.findUniqueOrThrow({ where: { id: item.id } })).mediaId).toBe(
      media.id,
    )
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'UPDATE' } })
    expect(log.metadata).toEqual({ fields: ['isPublished'], locales: ['id'] })
    expect((await call('patch', `/gallery/${MISSING}`, { isPublished: true })).status).toBe(404)
    expect((await call('get', `/gallery/${MISSING}`)).status).toBe(404)
  })

  it('deletes only the gallery row, keeping the media, and then the media can be added again', async () => {
    const media = await createMedia(prisma)
    const item = await createGalleryItem(prisma, media.id)
    const { call, admin } = await as()

    expect((await call('delete', `/gallery/${item.id}`)).status).toBe(204)

    expect(await prisma.galleryItem.count()).toBe(0)
    expect(await prisma.mediaAsset.findUnique({ where: { id: media.id } })).not.toBeNull()
    const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'DELETE' } })
    expect(log).toMatchObject({ adminUserId: admin.id, entityId: item.id })
    expect((await call('delete', `/gallery/${item.id}`)).status).toBe(404)
    expect((await call('post', '/gallery', { mediaId: media.id })).status).toBe(201)
  })

  it('reorders (204) and refuses unknown or duplicate ids without changing anything', async () => {
    const [m1, m2, m3] = await Promise.all([
      createMedia(prisma),
      createMedia(prisma),
      createMedia(prisma),
    ])
    const a = await createGalleryItem(prisma, m1.id, { sortOrder: 1 })
    const b = await createGalleryItem(prisma, m2.id, { sortOrder: 2 })
    const c = await createGalleryItem(prisma, m3.id, { sortOrder: 3 })
    const { call } = await as()
    const order = async () =>
      (await prisma.galleryItem.findMany({ orderBy: { sortOrder: 'asc' } })).map((row) => row.id)

    expect((await call('patch', '/gallery/reorder', { ids: [c.id, a.id, b.id] })).status).toBe(204)
    expect(await order()).toEqual([c.id, a.id, b.id])
    expect((await call('patch', '/gallery/reorder', { ids: [a.id, MISSING] })).status).toBe(400)
    expect((await call('patch', '/gallery/reorder', { ids: [a.id, a.id] })).status).toBe(400)
    expect(await order()).toEqual([c.id, a.id, b.id])
  })

  it('shows published items publicly and hides unpublished ones; the media is then protected from deletion', async () => {
    await createBusinessProfile(prisma)
    await createOutlet(prisma, { isPrimary: true })
    const media = await createMedia(prisma)
    const hiddenMedia = await createMedia(prisma)
    const { call, app } = await as('OWNER')
    const item = bodyOf<ItemBody>(
      await call('post', '/gallery', {
        mediaId: media.id,
        translations: { id: { caption: 'Terlihat' } },
      }),
    )
    await call('post', '/gallery', { mediaId: hiddenMedia.id, isPublished: false })

    const listed = await request(app).get('/api/v1/gallery')
    const inUse = await call('delete', `/media/${media.id}`)

    expect(bodyOf<{ caption: string }[]>(listed).map((entry) => entry.caption)).toEqual([
      'Terlihat',
    ])
    expect(inUse.status).toBe(409)

    await call('patch', `/gallery/${item.id}`, { isPublished: false })
    expect(bodyOf<unknown[]>(await request(app).get('/api/v1/gallery'))).toEqual([])
  })

  describe('translations', () => {
    it('gives an item added without captions an empty caption in the default language', async () => {
      const media = await createMedia(prisma)
      const { call } = await as()

      const res = await call('post', '/gallery', { mediaId: media.id })

      expect(res.status).toBe(201)
      expect(bodyOf<ItemBody>(res).translations).toEqual({ id: { caption: null } })
    })

    it('adds an English caption later and removes it again, never the default one', async () => {
      const media = await createMedia(prisma)
      const item = await createGalleryItem(prisma, media.id, { caption: 'Toko' })
      const { call } = await as()

      const added = await call('patch', `/gallery/${item.id}`, {
        translations: { en: { caption: 'Shop' } },
      })

      expect(bodyOf<ItemBody>(added).translations).toEqual({
        id: { caption: 'Toko' },
        en: { caption: 'Shop' },
      })
      expect((await call('delete', `/gallery/${item.id}/translations/en`)).status).toBe(204)
      expect((await call('delete', `/gallery/${item.id}/translations/id`)).status).toBe(400)
      expect((await call('delete', `/gallery/${item.id}/translations/en`)).status).toBe(404)
      expect(await prisma.galleryItemTranslation.count({ where: { galleryItemId: item.id } })).toBe(
        1,
      )
    })
  })
})
