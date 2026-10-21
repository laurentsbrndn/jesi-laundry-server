import { describe, expect, it } from 'vitest'
import { booleanFlag } from './query.js'
import { slugParams } from './slug.js'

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
