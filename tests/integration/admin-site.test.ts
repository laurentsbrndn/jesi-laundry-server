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
import { createBusinessProfile, createMedia } from '../factories/index.js'
import { inIndonesian } from '../helpers/translations.js'

const TEXT_KEYS = ['tagline', 'about', 'whatsappGreeting', 'metaTitle', 'metaDescription']

/** The default-language tagline of the stored profile. */
async function taglineOf(prisma: PrismaClient): Promise<string | null | undefined> {
  const row = await prisma.businessProfileTranslation.findFirst({
    where: { profileId: 1, locale: 'id' },
  })
  return row?.tagline
}

const IP = '203.0.113.7'

interface ProfileBody {
  name: string
  legalName: string | null
  translations: Record<string, { tagline: string | null }>
  whatsappNumber: string
  phone: string | null
  email: string | null
  instagramUrl: string | null
  foundedYear: number | null
  timezone: string
  logoId: string | null
  logo: { url: string } | null
}

describe.skipIf(!hasTestDatabase)('admin business profile /site (Neon test branch)', () => {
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

  async function as(role: 'OWNER' | 'EDITOR') {
    const admin = await createAdmin(prisma, { role })
    const { cookie } = await createSessionRow(prisma, admin.id)
    const { app } = createAdminTestApp()
    const get = () => request(app).get('/api/v1/admin/site').set('Cookie', cookie)
    const patch = (body: unknown) =>
      request(app)
        .patch('/api/v1/admin/site')
        .set('Cookie', cookie)
        .set('Origin', ALLOWED_ORIGIN)
        .set('X-Real-IP', IP)
        .send(inIndonesian(body, TEXT_KEYS) as object)
    return { admin, app, cookie, get, patch }
  }

  describe('access control', () => {
    it('is OWNER only: EDITOR gets 403, anonymous gets 401, and a write needs an Origin', async () => {
      await createBusinessProfile(prisma)
      const editor = await as('EDITOR')
      const owner = await as('OWNER')

      expect((await editor.get()).status).toBe(403)
      expect((await editor.patch({ tagline: 'x' })).status).toBe(403)
      expect((await request(owner.app).get('/api/v1/admin/site')).status).toBe(401)
      expect(
        (
          await request(owner.app)
            .patch('/api/v1/admin/site')
            .set('Cookie', owner.cookie)
            .send({ tagline: 'x' })
        ).status,
      ).toBe(403)
      expect(await taglineOf(prisma)).toBeNull()
    })
  })

  describe('GET /admin/site', () => {
    it('returns the profile with its images, without secrets', async () => {
      const logo = await createMedia(prisma)
      await createBusinessProfile(prisma, { logoId: logo.id, tagline: 'Bersih dan wangi' })
      const { get } = await as('OWNER')

      const res = await get()

      expect(res.status).toBe(200)
      expect(res.headers['cache-control']).toBe('no-store')
      const data = (res.body as { data: ProfileBody }).data
      expect(data).toMatchObject({
        name: 'Jesi Laundry',
        translations: { id: { tagline: 'Bersih dan wangi' } },
        logoId: logo.id,
        timezone: 'Asia/Jakarta',
      })
      expect(data.logo?.url).toBe(logo.url)
      for (const key of SECRET_KEYS) expect(collectKeys(res.body).has(key), key).toBe(false)
    })

    it('answers 404 when the profile has not been set up', async () => {
      const { get } = await as('OWNER')

      const res = await get()

      expect(res.status).toBe(404)
      expect((res.body as { error: { message: string } }).error.message).toBe(
        'Business profile is not set up',
      )
    })
  })

  describe('PATCH /admin/site', () => {
    it('updates only the sent fields, normalizes them, and audits field names without values', async () => {
      await createBusinessProfile(prisma, {
        instagramUrl: 'https://instagram.com/lama',
        tagline: 'Lama',
      })
      const { patch, admin } = await as('OWNER')

      const res = await patch({
        tagline: '  Bersih   dan wangi ',
        phone: '(021) 555 0123',
        email: 'Halo@Jesi.ID',
        foundedYear: 2020,
        timezone: 'Asia/Makassar',
      })

      expect(res.status).toBe(200)
      expect((res.body as { data: ProfileBody }).data).toMatchObject({
        translations: { id: { tagline: 'Bersih dan wangi' } },
        phone: '+62215550123',
        email: 'halo@jesi.id',
        foundedYear: 2020,
        timezone: 'Asia/Makassar',
        instagramUrl: 'https://instagram.com/lama',
        name: 'Jesi Laundry',
      })
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'UPDATE',
        entityType: 'business_profile',
        entityId: '1',
        metadata: { fields: ['phone', 'email', 'foundedYear', 'timezone'], locales: ['id'] },
        ipHash: hashIp(IP),
      })
      expect(JSON.stringify(log)).not.toContain('Bersih')
      expect(JSON.stringify(log)).not.toContain('555')
    })

    it('clears optional fields with null or an empty string', async () => {
      await createBusinessProfile(prisma, {
        instagramUrl: 'https://instagram.com/jesi',
        tagline: 'Halo',
        phone: '+62215550123',
      })
      const { patch } = await as('OWNER')

      const res = await patch({ instagramUrl: null, tagline: '', phone: '   ' })

      expect((res.body as { data: ProfileBody }).data).toMatchObject({
        instagramUrl: null,
        translations: { id: { tagline: null } },
        phone: null,
      })
    })

    it('never clears the name or WhatsApp number', async () => {
      await createBusinessProfile(prisma)
      const { patch } = await as('OWNER')

      for (const body of [
        { name: null },
        { name: '' },
        { whatsappNumber: null },
        { whatsappNumber: '' },
      ]) {
        expect((await patch(body)).status, JSON.stringify(body)).toBe(400)
      }
      expect(await prisma.businessProfile.findUniqueOrThrow({ where: { id: 1 } })).toMatchObject({
        name: 'Jesi Laundry',
        whatsappNumber: '+6281200000000',
      })
    })

    it('creates the profile on first use, but only with a name and WhatsApp number', async () => {
      const { patch, admin } = await as('OWNER')

      const missing = await patch({ tagline: 'Halo' })
      const created = await patch({
        name: 'Jesi Laundry',
        whatsappNumber: '0812-0000-0000',
        tagline: 'Halo',
      })

      expect(missing.status).toBe(400)
      expect(
        (missing.body as { error: { details: { path: string }[] } }).error.details.map(
          (detail) => detail.path,
        ),
      ).toEqual(['body.name', 'body.whatsappNumber'])
      expect(created.status).toBe(200)
      expect((created.body as { data: ProfileBody }).data).toMatchObject({
        name: 'Jesi Laundry',
        whatsappNumber: '+6281200000000',
        translations: { id: { tagline: 'Halo' } },
      })
      const [log] = await prisma.auditLog.findMany()
      expect(log).toMatchObject({
        adminUserId: admin.id,
        action: 'CREATE',
        entityType: 'business_profile',
      })
    })

    it.each([
      ['an http social link', { instagramUrl: 'http://instagram.com/jesi' }],
      ['a social link on the wrong platform', { instagramUrl: 'https://tiktok.com/@jesi' }],
      ['a look-alike host', { facebookUrl: 'https://facebook.com.evil.example/jesi' }],
      ['a javascript URL', { tiktokUrl: 'javascript:alert(1)' }],
      ['an invalid phone', { phone: '123' }],
      ['a foreign WhatsApp number', { whatsappNumber: '+14155550100' }],
      ['an invalid email', { email: 'nope' }],
      ['an unknown time zone', { timezone: 'Asia/Nowhere' }],
      ['a founded year in the future', { foundedYear: 2999 }],
      ['an over-long meta title', { metaTitle: 'x'.repeat(71) }],
      ['an empty body', {}],
    ])('rejects %s and changes nothing', async (_case, body) => {
      await createBusinessProfile(prisma, { tagline: 'Awal' })
      const { patch } = await as('OWNER')

      const res = await patch(body)

      expect(res.status).toBe(400)
      expect((res.body as { error: { code: string } }).error.code).toBe('VALIDATION_ERROR')
      expect(await taglineOf(prisma)).toBe('Awal')
      expect(await prisma.auditLog.count()).toBe(0)
    })

    it('answers 400 on the field for media that does not exist, and accepts real media', async () => {
      await createBusinessProfile(prisma)
      const logo = await createMedia(prisma)
      const { patch } = await as('OWNER')

      const bad = await patch({
        logoId: '0192f3a4-5b6c-7d8e-9f01-23456789abcd',
        ogImageId: logo.id,
      })
      const good = await patch({ logoId: logo.id, ogImageId: logo.id })

      expect(bad.status).toBe(400)
      expect((bad.body as { error: { details: { path: string }[] } }).error.details).toEqual([
        expect.objectContaining({ path: 'body.logoId' }),
      ])
      expect((await prisma.businessProfile.findUniqueOrThrow({ where: { id: 1 } })).logoId).toBe(
        logo.id,
      )
      expect((good.body as { data: ProfileBody }).data.logo?.url).toBe(logo.url)
    })

    it('ignores fields the client must not set', async () => {
      await createBusinessProfile(prisma)
      const { patch } = await as('OWNER')

      await patch({ tagline: 'Halo', id: 2, updatedAt: '2000-01-01T00:00:00Z' })

      expect(await prisma.businessProfile.count()).toBe(1)
      expect(
        (
          await prisma.businessProfile.findUniqueOrThrow({ where: { id: 1 } })
        ).updatedAt.getFullYear(),
      ).toBeGreaterThan(2000)
    })
  })

  it('an admin edit shows up in the public /site bundle', async () => {
    await createBusinessProfile(prisma)
    const { patch, app } = await as('OWNER')

    await patch({ name: 'Jesi Laundry Premium', tagline: 'Baru' })
    const publicSite = await request(app).get('/api/v1/site')

    expect(
      (publicSite.body as { data: { businessProfile: { name: string; tagline: string } } }).data
        .businessProfile,
    ).toMatchObject({
      name: 'Jesi Laundry Premium',
      tagline: 'Baru',
    })
  })

  describe('translations', () => {
    it('creating the profile needs the default language', async () => {
      const { patch } = await as('OWNER')

      const res = await patch({
        name: 'Jesi Laundry',
        whatsappNumber: '0812-0000-0000',
        translations: { en: { tagline: 'Hello' } },
      })

      expect(res.status).toBe(400)
      expect(JSON.stringify(res.body)).toContain('body.translations')
      expect(await prisma.businessProfile.count()).toBe(0)
      expect(await prisma.businessProfileTranslation.count()).toBe(0)
    })

    it('stores English texts next to the Indonesian ones and shows them on /site?lang=en', async () => {
      await createBusinessProfile(prisma, { tagline: 'Bersih' })
      const { patch, app, get } = await as('OWNER')

      const res = await patch({
        translations: {
          en: { tagline: 'Clean', whatsappGreeting: 'Hello Jesi', metaTitle: 'Jesi Laundry' },
        },
      })

      expect(res.status).toBe(200)
      const data = (res.body as { data: ProfileBody }).data
      expect(Object.keys(data.translations).sort()).toEqual(['en', 'id'])
      expect(data.translations.id?.tagline).toBe('Bersih')
      expect(((await get()).body as { data: ProfileBody }).data.translations.en?.tagline).toBe(
        'Clean',
      )
      const site = await request(app).get('/api/v1/site?lang=en')
      const profile = (
        site.body as { data: { businessProfile: { tagline: string; fallback: boolean } } }
      ).data.businessProfile
      expect(profile).toMatchObject({ tagline: 'Clean', fallback: false })
    })

    it('deletes a language, never the default one', async () => {
      await createBusinessProfile(prisma, { moreTexts: { en: { tagline: 'Clean' } } })
      const { admin, app, cookie } = await as('OWNER')
      const remove = (locale: string) =>
        request(app)
          .delete(`/api/v1/admin/site/translations/${locale}`)
          .set('Cookie', cookie)
          .set('Origin', ALLOWED_ORIGIN)
          .set('X-Real-IP', IP)

      expect((await remove('en')).status).toBe(204)
      expect((await remove('id')).status).toBe(400)
      expect((await remove('en')).status).toBe(404)
      expect((await remove('fr')).status).toBe(400)
      expect(await prisma.businessProfileTranslation.count()).toBe(1)
      const log = await prisma.auditLog.findFirstOrThrow({ where: { action: 'UPDATE' } })
      expect(log).toMatchObject({ adminUserId: admin.id })
      expect(log.metadata).toEqual({ fields: ['translations'], removedLocale: 'en' })
    })

    it('only the OWNER may delete a translation', async () => {
      await createBusinessProfile(prisma, { moreTexts: { en: { tagline: 'Clean' } } })
      const { app, cookie } = await as('EDITOR')

      const res = await request(app)
        .delete('/api/v1/admin/site/translations/en')
        .set('Cookie', cookie)
        .set('Origin', ALLOWED_ORIGIN)

      expect(res.status).toBe(403)
    })
  })
})
