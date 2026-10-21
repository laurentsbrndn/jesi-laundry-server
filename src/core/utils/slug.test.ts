import { describe, expect, it } from 'vitest'
import { booleanFlag } from './query.js'
import { MAX_SLUG_LENGTH, slugParams, slugify, uniqueSlug } from './slug.js'

describe('slugParams', () => {
  it.each(['cuci-setrika', 'bed-cover', 'a', 'promo-2026'])('accepts %s', (slug) => {
    expect(slugParams.parse({ slug })).toEqual({ slug })
  })

  it.each([
    'Cuci-Setrika',
    'cuci_setrika',
    '-cuci',
    'cuci-',
    'cuci--setrika',
    'cuci setrika',
    '',
    'a'.repeat(171),
  ])('rejects %j', (slug) => {
    expect(slugParams.safeParse({ slug }).success).toBe(false)
  })
})

describe('booleanFlag', () => {
  it('maps "true" and "false" to booleans', () => {
    expect(booleanFlag.parse('true')).toBe(true)
    expect(booleanFlag.parse('false')).toBe(false)
  })

  it.each(['1', 'yes', 'TRUE', ''])('rejects %j', (value) => {
    expect(booleanFlag.safeParse(value).success).toBe(false)
  })
})

describe('slugify', () => {
  it.each([
    ['Cuci Sepatu & Tas!', 'cuci-sepatu-tas'],
    ['  Jesi   Laundry  ', 'jesi-laundry'],
    ['Cabang Kemang -- Selatan', 'cabang-kemang-selatan'],
    ['Pâtisserie Éclair', 'patisserie-eclair'],
    ['UPPER lower 123', 'upper-lower-123'],
    ['Jl. Merdeka No.5/7', 'jl-merdeka-no-5-7'],
    ['already-a-slug', 'already-a-slug'],
  ])('%j -> %s', (name, expected) => {
    expect(slugify(name)).toBe(expected)
  })

  it.each(['', '   ', '!!!', '***---***', '日本語'])('gives an empty slug for %j', (name) => {
    expect(slugify(name)).toBe('')
  })

  it('cuts to the maximum length without a trailing hyphen', () => {
    const slug = slugify(`${'a'.repeat(118)} bbb ccc`)

    expect(slug.length).toBeLessThanOrEqual(MAX_SLUG_LENGTH)
    expect(slug.endsWith('-')).toBe(false)
    expect(slugify('word '.repeat(50), 20)).toBe('word-word-word-word')
  })

  it('produces slugs that the slug schema accepts', () => {
    for (const name of ['Cuci Sepatu & Tas!', 'Éclair 2', 'a b c']) {
      expect(slugParams.safeParse({ slug: slugify(name) }).success).toBe(true)
    }
  })
})

describe('uniqueSlug', () => {
  const taken =
    (...slugs: string[]) =>
    (slug: string) =>
      Promise.resolve(slugs.includes(slug))

  it('returns the base when it is free', async () => {
    await expect(uniqueSlug('outlet', taken())).resolves.toBe('outlet')
  })

  it('adds the first free numeric suffix starting at 2', async () => {
    await expect(uniqueSlug('outlet', taken('outlet'))).resolves.toBe('outlet-2')
    await expect(uniqueSlug('outlet', taken('outlet', 'outlet-2', 'outlet-3'))).resolves.toBe(
      'outlet-4',
    )
  })

  it('keeps the result within the maximum length', async () => {
    const base = 'a'.repeat(120)

    const slug = await uniqueSlug(base, taken(base), 120)

    expect(slug).toBe(`${'a'.repeat(118)}-2`)
    expect(slug.length).toBe(120)
  })

  it('gives up with an error instead of looping forever', async () => {
    await expect(uniqueSlug('x', () => Promise.resolve(true))).rejects.toThrowError('free slug')
  })
})
