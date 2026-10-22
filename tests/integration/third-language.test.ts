import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import {
  ALLOWED_ORIGIN,
  createAdmin,
  createAdminTestApp,
  createSessionRow,
} from '../helpers/admin.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'
import { createFaq } from '../factories/index.js'
import { json } from '../helpers/app.js'

// Adding a language is a configuration change only: this fake French is the one extra list entry.
vi.mock('../../src/core/i18n/locales.js', () => {
  const LOCALES = [
    { code: 'id', name: 'Bahasa Indonesia' },
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Français' },
  ]
  const SUPPORTED_LOCALES = LOCALES.map((locale) => locale.code)
  return {
    LOCALES,
    DEFAULT_LOCALE: 'id',
    SUPPORTED_LOCALES,
    isSupportedLocale: (value: string) => SUPPORTED_LOCALES.includes(value),
  }
})

const IP = '203.0.113.7'

describe.skipIf(!hasTestDatabase)(
  'a third language by configuration only (Neon test branch)',
  () => {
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

    async function session() {
      const admin = await createAdmin(prisma, { role: 'OWNER' })
      const { cookie } = await createSessionRow(prisma, admin.id)
      const { app } = createAdminTestApp()
      const write = (method: 'post' | 'patch' | 'delete', path: string, body?: object) =>
        request(app)
          [method](`/api/v1/admin${path}`)
          .set('Cookie', cookie)
          .set('Origin', ALLOWED_ORIGIN)
          .set('X-Real-IP', IP)
          .send(body)
      return { app, write }
    }

    it('lists the new language in /locales', async () => {
      const { app } = await session()

      const res = await request(app).get('/api/v1/locales')

      expect(
        json<{ supported: { code: string }[] }>(res).data.supported.map((locale) => locale.code),
      ).toEqual(['id', 'en', 'fr'])
    })

    it('accepts French translations from the admin API without any schema change', async () => {
      const { app, write } = await session()

      const created = await write('post', '/faqs', {
        translations: {
          id: { question: 'Apakah buka hari Minggu?', answer: 'Ya.' },
          fr: { question: 'Êtes-vous ouverts le dimanche ?', answer: 'Oui.' },
        },
      })

      expect(created.status).toBe(201)
      expect(Object.keys(json<{ translations: object }>(created).data.translations)).toEqual([
        'id',
        'fr',
      ])
      const fr = await request(app).get('/api/v1/faqs?lang=fr')
      expect(json<object[]>(fr).data[0]).toMatchObject({
        question: 'Êtes-vous ouverts le dimanche ?',
        fallback: false,
      })
      expect(json(fr).meta).toEqual({ locale: 'fr', fallback: false })
    })

    it('falls back to the default language for rows without French, and flags it', async () => {
      const { app } = await session()
      await createFaq(prisma, { question: 'Hanya Indonesia?' })

      const res = await request(app).get('/api/v1/faqs?lang=fr')

      expect(json<object[]>(res).data[0]).toMatchObject({
        question: 'Hanya Indonesia?',
        fallback: true,
      })
      expect(json(res).meta).toEqual({ locale: 'fr', fallback: true })
    })

    it('adds and removes a French translation like any other language', async () => {
      const { write } = await session()
      const faq = await createFaq(prisma)

      const added = await write('patch', `/faqs/${faq.id}`, {
        translations: { fr: { question: 'Quelle est la durée ?', answer: '48 heures.' } },
      })
      const removed = await write('delete', `/faqs/${faq.id}/translations/fr`)

      expect(added.status).toBe(200)
      expect(removed.status).toBe(204)
      expect(await prisma.faqTranslation.count({ where: { faqId: faq.id } })).toBe(1)
    })

    it('still rejects a language that is not in the list', async () => {
      const { app, write } = await session()

      const read = await request(app).get('/api/v1/faqs?lang=de')
      const created = await write('post', '/faqs', {
        translations: {
          id: { question: 'Apakah buka hari Minggu?', answer: 'Ya.' },
          de: { question: 'Sonntags geöffnet?', answer: 'Ja.' },
        },
      })

      expect(read.status).toBe(400)
      expect(created.status).toBe(400)
    })
  },
)
