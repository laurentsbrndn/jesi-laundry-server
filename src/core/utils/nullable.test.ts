import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { definedFields } from './object.js'
import { isValidTimeZone, nullableField } from './nullable.js'

describe('nullableField', () => {
  const schema = nullableField(z.string().max(5))

  it('passes values through and turns null, empty, and blank into null', () => {
    expect(schema.parse('abc')).toBe('abc')
    expect(schema.parse(null)).toBeNull()
    expect(schema.parse('')).toBeNull()
    expect(schema.parse('   ')).toBeNull()
  })

  it('still validates real values', () => {
    expect(schema.safeParse('toolong').success).toBe(false)
    expect(schema.safeParse(5).success).toBe(false)
  })
})

describe('isValidTimeZone', () => {
  it.each([
    'Asia/Jakarta',
    'Asia/Makassar',
    'Asia/Jayapura',
    'UTC',
    'America/Argentina/Buenos_Aires',
  ])('accepts %s', (zone) => {
    expect(isValidTimeZone(zone)).toBe(true)
  })

  it.each([
    '',
    'WIB',
    'Jakarta',
    '+07:00',
    'Asia/Nowhere',
    'Asia/Jakarta; DROP',
    ' Asia/Jakarta',
    'asia',
  ])('rejects %j', (zone) => {
    expect(isValidTimeZone(zone)).toBe(false)
  })
})

describe('definedFields', () => {
  it('drops undefined values but keeps null, false, 0, and empty strings', () => {
    expect(definedFields({ a: 1, b: undefined, c: null, d: false, e: 0, f: '' })).toEqual({
      a: 1,
      c: null,
      d: false,
      e: 0,
      f: '',
    })
  })
})
