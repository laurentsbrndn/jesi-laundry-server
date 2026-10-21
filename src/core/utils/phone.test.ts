import { describe, expect, it } from 'vitest'
import { normalizeIndonesianPhone, phoneSchema } from './phone.js'

describe('normalizeIndonesianPhone', () => {
  it.each([
    ['081234567890', '+6281234567890'],
    ['0812-3456-7890', '+6281234567890'],
    ['0812 3456 7890', '+6281234567890'],
    ['(0812) 3456.7890', '+6281234567890'],
    ['6281234567890', '+6281234567890'],
    ['+6281234567890', '+6281234567890'],
    ['+62 812-3456-7890', '+6281234567890'],
    ['+62 0812 3456 7890', '+6281234567890'],
    ['  081234567890  ', '+6281234567890'],
    ['081234567890\n', '+6281234567890'],
    ['02155550123', '+622155550123'],
    ['0215555012', '+62215555012'],
  ])('%j -> %s', (input, expected) => {
    expect(normalizeIndonesianPhone(input)).toBe(expected)
  })

  it.each([
    '',
    '   ',
    'abc',
    '0812abc7890',
    '+1 415 555 0100',
    '+441234567890',
    '81234567890',
    '0812345',
    '08123456789012345',
    '+62',
    '00812345678',
    '0812-3456-7890 ext 5',
  ])('rejects %j', (input) => {
    expect(normalizeIndonesianPhone(input)).toBeNull()
  })

  it('stays within the 20 character column', () => {
    const longest = normalizeIndonesianPhone('0899999999999')

    expect(longest).toBe('+62899999999999')
    expect((longest ?? '').length).toBeLessThanOrEqual(20)
  })
})

describe('phoneSchema', () => {
  it('outputs the normalized number', () => {
    expect(phoneSchema.parse(' 0812-3456-7890 ')).toBe('+6281234567890')
  })

  it('reports a readable issue for invalid numbers', () => {
    const result = phoneSchema.safeParse('123')

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('Must be a valid Indonesian phone number')
  })

  it('rejects overly long input before normalizing', () => {
    expect(phoneSchema.safeParse('0'.repeat(31)).success).toBe(false)
  })
})
