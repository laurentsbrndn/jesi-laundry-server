import { describe, expect, it } from 'vitest'
import { createUpdateBusinessProfileBody } from './business-profile.admin.schema.js'

const schema = createUpdateBusinessProfileBody(() => new Date('2026-10-21T03:00:00.000Z'))

describe('update business profile body', () => {
  it('accepts a single field (partial update)', () => {
    expect(schema.parse({ translations: { id: { tagline: '  Bersih   dan wangi ' } } })).toEqual({
      translations: { id: { tagline: 'Bersih dan wangi' } },
    })
  })

  it('takes the language texts in translations, any language alone on update, none unsupported', () => {
    expect(
      schema.safeParse({ translations: { en: { tagline: 'Clean', about: 'About us' } } }).success,
    ).toBe(true)
    expect(schema.safeParse({ translations: { fr: { tagline: 'Propre' } } }).success).toBe(false)
    expect(schema.safeParse({ tagline: 'Bersih' }).success).toBe(false)
  })

  it('normalizes phone numbers, email, and text', () => {
    expect(
      schema.parse({
        whatsappNumber: '0812-3456-7890',
        phone: '(021) 555 0123',
        email: 'Halo@Jesi.ID',
        name: '  Jesi   Laundry ',
      }),
    ).toEqual({
      whatsappNumber: '+6281234567890',
      phone: '+62215550123',
      email: 'halo@jesi.id',
      name: 'Jesi Laundry',
    })
  })

  it('clears optional fields with null or an empty string, but not required ones', () => {
    expect(
      schema.parse({
        legalName: null,
        translations: { id: { tagline: '', about: '   ' } },
        phone: '',
        email: null,
        instagramUrl: '',
        foundedYear: null,
        logoId: null,
        ogImageId: '',
      }),
    ).toEqual({
      legalName: null,
      translations: { id: { tagline: null, about: null } },
      phone: null,
      email: null,
      instagramUrl: null,
      foundedYear: null,
      logoId: null,
      ogImageId: null,
    })
    expect(schema.safeParse({ name: null }).success).toBe(false)
    expect(schema.safeParse({ name: '' }).success).toBe(false)
    expect(schema.safeParse({ whatsappNumber: null }).success).toBe(false)
    expect(schema.safeParse({ whatsappNumber: '' }).success).toBe(false)
    expect(schema.safeParse({ timezone: null }).success).toBe(false)
  })

  it('keeps line breaks in about', () => {
    expect(
      schema.parse({ translations: { id: { about: 'Baris satu\r\nBaris dua' } } }).translations?.id
        ?.about,
    ).toBe('Baris satu\nBaris dua')
  })

  it('accepts social links on the right platform only', () => {
    expect(
      schema.safeParse({
        instagramUrl: 'https://www.instagram.com/jesi',
        tiktokUrl: 'https://www.tiktok.com/@jesi',
        facebookUrl: 'https://fb.me/jesi',
        googleBusinessUrl: 'https://g.page/jesi',
      }).success,
    ).toBe(true)
    expect(schema.safeParse({ instagramUrl: 'https://tiktok.com/@jesi' }).success).toBe(false)
    expect(schema.safeParse({ tiktokUrl: 'https://instagram.com/jesi' }).success).toBe(false)
  })

  it.each([
    ['instagramUrl', 'http://instagram.com/jesi'],
    ['instagramUrl', 'javascript:alert(1)'],
    ['facebookUrl', 'https://facebook.com.evil.example/jesi'],
    ['googleBusinessUrl', 'https://evil.example/g.page'],
    ['tiktokUrl', 'https://user:pass@tiktok.com/@jesi'],
  ])('rejects %s = %s', (field, value) => {
    expect(schema.safeParse({ [field]: value }).success).toBe(false)
  })

  it.each([
    ['a one-character name', { name: 'J' }],
    ['a name over 100 characters', { name: 'x'.repeat(101) }],
    ['an invalid phone', { phone: '12345' }],
    ['a foreign WhatsApp number', { whatsappNumber: '+14155550100' }],
    ['an invalid email', { email: 'nope' }],
    ['a tagline over 160 characters', { tagline: 'x'.repeat(161) }],
    ['a meta title over 70 characters', { metaTitle: 'x'.repeat(71) }],
    ['a meta description over 160 characters', { metaDescription: 'x'.repeat(161) }],
    ['a founded year before 1900', { foundedYear: 1899 }],
    ['a founded year in the future', { foundedYear: 2027 }],
    ['a non-integer founded year', { foundedYear: 2020.5 }],
    ['a text founded year', { foundedYear: '2020' }],
    ['an unknown time zone', { timezone: 'Asia/Nowhere' }],
    ['an offset time zone', { timezone: '+07:00' }],
    ['a non-UUID logo id', { logoId: 'abc' }],
  ])('rejects %s', (_case, body) => {
    expect(schema.safeParse(body).success).toBe(false)
  })

  it('accepts the current year and 1900 as founded year bounds', () => {
    expect(schema.safeParse({ foundedYear: 2026 }).success).toBe(true)
    expect(schema.safeParse({ foundedYear: 1900 }).success).toBe(true)
  })

  it('requires at least one field', () => {
    expect(schema.safeParse({}).success).toBe(false)
    expect(schema.safeParse({ unknown: 1 }).success).toBe(false)
  })

  it('strips unknown fields such as id or updatedAt', () => {
    expect(
      Object.keys(schema.parse({ name: 'Jesi', id: 2, updatedAt: 'x', passwordHash: 'y' })),
    ).toEqual(['name'])
  })
})
