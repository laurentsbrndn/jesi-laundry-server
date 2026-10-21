import { describe, expect, it } from 'vitest'
import { minutesToHHmm } from './time.js'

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
