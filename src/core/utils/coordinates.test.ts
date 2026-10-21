import { describe, expect, it } from 'vitest'
import { isInsideIndonesia } from './coordinates.js'

describe('isInsideIndonesia', () => {
  it.each([
    ['Jakarta', -6.2, 106.816666],
    ['Surabaya', -7.25, 112.75],
    ['Medan', 3.59, 98.67],
    ['Jayapura', -2.53, 140.7],
    ['the box corners', -11, 95],
    ['the other corner', 6, 141],
  ])('%s is inside', (_name, lat, lng) => {
    expect(isInsideIndonesia(lat, lng)).toBe(true)
  })

  it.each([
    ['Singapore', 1.35, 103.82, true],
    ['London', 51.5, -0.12, false],
    ['swapped latitude and longitude', 106.8, -6.2, false],
    ['the equator in the Atlantic', 0, -30, false],
    ['just south of the box', -11.01, 120, false],
    ['just east of the box', -2, 141.01, false],
  ])('%s', (_name, lat, lng, inside) => {
    expect(isInsideIndonesia(lat, lng)).toBe(inside)
  })
})
