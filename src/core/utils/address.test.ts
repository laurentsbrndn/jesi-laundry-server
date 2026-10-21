import { describe, expect, it } from 'vitest'
import { formatFullAddress } from './address.js'

const base = {
  line: 'Jl. Contoh No. 1',
  village: 'Kelurahan A',
  district: 'Kecamatan B',
  city: 'Jakarta',
  province: 'DKI Jakarta',
  postalCode: '10110',
}

describe('formatFullAddress', () => {
  it('joins all parts in order with the postal code last', () => {
    expect(formatFullAddress(base)).toBe(
      'Jl. Contoh No. 1, Kelurahan A, Kecamatan B, Jakarta, DKI Jakarta 10110',
    )
  })

  it('skips a missing village and postal code', () => {
    expect(formatFullAddress({ ...base, village: null, postalCode: null })).toBe(
      'Jl. Contoh No. 1, Kecamatan B, Jakarta, DKI Jakarta',
    )
  })

  it('skips blank parts', () => {
    expect(formatFullAddress({ ...base, village: '  ', postalCode: '' })).toBe(
      'Jl. Contoh No. 1, Kecamatan B, Jakarta, DKI Jakarta',
    )
  })
})
