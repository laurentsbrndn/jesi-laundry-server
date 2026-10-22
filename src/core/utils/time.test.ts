import { describe, expect, it } from 'vitest'
import { hhmmSchema, hhmmToMinutes, isoDateTimeSchema, minutesToHHmm } from './time.js'

describe('minutesToHHmm', () => {
  it.each([
    [0, '00:00'],
    [420, '07:00'],
    [485, '08:05'],
    [1260, '21:00'],
    [1439, '23:59'],
  ])('%i -> %s', (minutes, expected) => {
    expect(minutesToHHmm(minutes)).toBe(expected)
  })
})

describe('hhmmToMinutes and hhmmSchema', () => {
  it.each([
    ['00:00', 0],
    ['07:00', 420],
    ['08:05', 485],
    ['21:00', 1260],
    ['23:59', 1439],
  ])('%s -> %i and back', (value, minutes) => {
    expect(hhmmToMinutes(value)).toBe(minutes)
    expect(minutesToHHmm(minutes)).toBe(value)
  })

  it.each(['07:00', '00:00', '23:59', '12:30'])('accepts %s', (value) => {
    expect(hhmmSchema.safeParse(value).success).toBe(true)
  })

  it.each(['24:00', '7:00', '07:60', '07-00', '0700', '', '07:00:00', ' 07:00', '25:00', 'ab:cd'])(
    'rejects %j',
    (value) => {
      expect(hhmmSchema.safeParse(value).success).toBe(false)
    },
  )
})

describe('isoDateTimeSchema', () => {
  it('parses Z and offset times to the same instant in UTC', () => {
    expect(isoDateTimeSchema.parse('2026-11-01T00:00:00+07:00').toISOString()).toBe(
      '2026-10-31T17:00:00.000Z',
    )
    expect(isoDateTimeSchema.parse('2026-10-31T17:00:00Z').toISOString()).toBe(
      '2026-10-31T17:00:00.000Z',
    )
  })

  it.each(['2026-11-01', '2026-11-01T00:00:00', 'not a date', '2026-13-01T00:00:00Z', ''])(
    'rejects %j',
    (value) => {
      expect(isoDateTimeSchema.safeParse(value).success).toBe(false)
    },
  )
})
