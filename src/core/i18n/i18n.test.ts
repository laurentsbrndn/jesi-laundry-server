import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { errorHandler } from '../middleware/error-handler.js'
import { requestId } from '../middleware/request-id.js'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, isSupportedLocale } from './locales.js'
import { createTranslationPicker, toTranslationMap, translationFilter } from './pick.js'
import { getLocale, localeMeta, publicLocale } from './public-locale.js'
import { langQuery, translationsBody } from './schema.js'
import { z } from 'zod'

describe('locales', () => {
  it('supports Indonesian (default) and English', () => {
    expect(DEFAULT_LOCALE).toBe('id')
    expect(SUPPORTED_LOCALES).toEqual(['id', 'en'])
    expect(isSupportedLocale('en')).toBe(true)
    expect(isSupportedLocale('fr')).toBe(false)
  })
})

describe('createTranslationPicker', () => {
  const rows = [
    { locale: 'id', name: 'Cuci' },
    { locale: 'en', name: 'Wash' },
  ]

  it('picks the requested language without a fallback', () => {
    const picker = createTranslationPicker('en')

    expect(picker.pick(rows).name).toBe('Wash')
    expect(picker.fellBack).toBe(false)
  })

  it('falls back to the default language and remembers it', () => {
    const picker = createTranslationPicker('en')

    expect(picker.pick([rows[0]!]).name).toBe('Cuci')
    expect(picker.fellBack).toBe(true)
  })

  it('stays flagged once any nested pick fell back', () => {
    const picker = createTranslationPicker('en')
    picker.pick(rows)
    picker.pick([rows[0]!])
    picker.pick(rows)

    expect(picker.fellBack).toBe(true)
  })

  it('throws when even the default translation is missing', () => {
    expect(() => createTranslationPicker('en').pick([{ locale: 'fr' }])).toThrowError(/default/)
  })

  it('asks the database for the requested and the default language only', () => {
    expect(translationFilter('en')).toEqual({ locale: { in: ['en', 'id'] } })
    expect(translationFilter('id')).toEqual({ locale: { in: ['id'] } })
  })

  it('builds the admin map keyed by language', () => {
    expect(toTranslationMap(rows, (row) => ({ name: row.name }))).toEqual({
      id: { name: 'Cuci' },
      en: { name: 'Wash' },
    })
  })
})

describe('translationsBody', () => {
  const create = translationsBody(z.object({ name: z.string() }), { requireDefault: true })
  const update = translationsBody(z.object({ name: z.string() }), { requireDefault: false })

  it('requires the default language on create', () => {
    expect(create.safeParse({ en: { name: 'x' } }).success).toBe(false)
    expect(create.safeParse({ id: { name: 'x' } }).success).toBe(true)
  })

  it('does not require it on update', () => {
    expect(update.safeParse({ en: { name: 'x' } }).success).toBe(true)
  })

  it('rejects an unsupported language with the key in the path', () => {
    const result = update.safeParse({ fr: { name: 'x' } })

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.path).toEqual(['fr'])
  })
})

describe('?lang= of the public API', () => {
  const app = express()
  app.use(requestId)
  app.use(publicLocale)
  app.get('/x', (_req, res) => {
    res.json({ locale: getLocale(res) })
  })
  app.post('/x', (_req, res) => {
    res.json({ locale: getLocale(res) ?? null })
  })
  app.use(errorHandler)

  it('defaults to the default language', async () => {
    expect((await request(app).get('/x')).body).toEqual({ locale: 'id' })
  })

  it('takes a supported language from the query', async () => {
    expect((await request(app).get('/x?lang=en')).body).toEqual({ locale: 'en' })
  })

  it('ignores Accept-Language completely', async () => {
    const res = await request(app).get('/x').set('Accept-Language', 'en-US,en;q=0.9')

    expect(res.body).toEqual({ locale: 'id' })
    expect(res.headers.vary).toBeUndefined()
  })

  it.each(['fr', '', 'EN', 'en,id'])('answers 400 VALIDATION_ERROR for lang=%j', async (lang) => {
    const res = await request(app).get('/x').query({ lang })

    expect(res.status).toBe(400)
    const error = (res.body as { error: { code: string; details: { path: string }[] } }).error
    expect(error.code).toBe('VALIDATION_ERROR')
    expect(error.details[0]?.path).toBe('query.lang')
  })

  it('does not look at the query of other methods', async () => {
    expect((await request(app).post('/x?lang=zz')).status).toBe(200)
  })

  it('parses with the shared schema', () => {
    expect(langQuery.parse({})).toEqual({ lang: 'id' })
  })
})

describe('localeMeta', () => {
  const res = { locals: { locale: 'en' } } as never

  it('flags a fallback found in a list item or a nested object', () => {
    expect(localeMeta(res, [{ fallback: false }, { fallback: true }])).toEqual({
      locale: 'en',
      fallback: true,
    })
    expect(localeMeta(res, { profile: { fallback: true } }).fallback).toBe(true)
  })

  it('is false when nothing fell back', () => {
    expect(localeMeta(res, [{ fallback: false }]).fallback).toBe(false)
  })
})
