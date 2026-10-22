import { describe, expect, it } from 'vitest'
import {
  createPromotionBody,
  listPromotionsQuery,
  updatePromotionBody,
} from './promotions.admin.schema.js'

const valid = {
  translations: { id: { title: '  Diskon   Akhir Tahun ' } },
  startsAt: '2026-12-01T00:00:00+07:00',
  endsAt: '2026-12-31T23:59:59+07:00',
}

describe('create promotion body', () => {
  it('parses dates with offsets to UTC and applies defaults', () => {
    const parsed = createPromotionBody.parse(valid)
    expect(parsed.translations.id?.title).toBe('Diskon Akhir Tahun')
    expect(parsed.startsAt.toISOString()).toBe('2026-11-30T17:00:00.000Z')
    expect(parsed.endsAt.toISOString()).toBe('2026-12-31T16:59:59.000Z')
    expect(parsed.isActive).toBe(true)
  })

  it('accepts the optional fields and clears them with null', () => {
    const parsed = createPromotionBody.parse({
      ...valid,
      slug: 'diskon',
      translations: {
        id: {
          title: 'Diskon',
          description: 'Baris 1\r\nBaris 2',
          badgeText: ' 20% ',
          terms: null,
        },
        en: { title: 'Discount' },
      },
      imageId: '',
    })
    expect(parsed).toMatchObject({
      slug: 'diskon',
      translations: {
        id: { description: 'Baris 1\nBaris 2', badgeText: '20%', terms: null },
        en: { title: 'Discount' },
      },
      imageId: null,
    })
  })

  it.each([
    ['an end before the start', { endsAt: '2026-11-01T00:00:00Z' }],
    ['an end equal to the start', { endsAt: valid.startsAt }],
    ['a date without an offset', { startsAt: '2026-12-01T00:00:00' }],
    ['a date only', { endsAt: '2026-12-31' }],
    ['a two-letter title', { translations: { id: { title: 'Hi' } } }],
    ['a 121-letter title', { translations: { id: { title: 'x'.repeat(121) } } }],
    ['a 41-letter badge', { translations: { id: { title: 'Promo', badgeText: 'x'.repeat(41) } } }],
    ['no default language', { translations: { en: { title: 'Discount' } } }],
    [
      'an unsupported language',
      { translations: { id: { title: 'Promo' }, fr: { title: 'Remise' } } },
    ],
    ['an uppercase slug', { slug: 'Diskon' }],
    ['a non-UUID image', { imageId: 'abc' }],
  ])('rejects %s', (_case, override) => {
    expect(createPromotionBody.safeParse({ ...valid, ...override }).success).toBe(false)
  })

  it('puts the end-before-start error on endsAt', () => {
    const result = createPromotionBody.safeParse({ ...valid, endsAt: '2026-11-01T00:00:00Z' })
    expect(result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'))).toEqual([
      'endsAt',
    ])
  })
})

describe('update promotion body and list query', () => {
  it('lets one date be sent alone and requires at least one field', () => {
    expect(
      updatePromotionBody.parse({ endsAt: '2027-01-31T00:00:00Z' }).endsAt?.toISOString(),
    ).toBe('2027-01-31T00:00:00.000Z')
    expect(updatePromotionBody.safeParse({}).success).toBe(false)
  })

  it('parses state and isActive filters', () => {
    expect(listPromotionsQuery.parse({ state: 'running', isActive: 'true' })).toMatchObject({
      state: 'running',
      isActive: true,
    })
    expect(listPromotionsQuery.safeParse({ state: 'later' }).success).toBe(false)
  })
})
