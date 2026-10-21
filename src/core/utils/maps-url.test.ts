import { describe, expect, it } from 'vitest'
import { directionsUrl, searchUrl } from './maps-url.js'

describe('maps urls', () => {
  it('builds directions with coordinates only when there is no Place ID', () => {
    expect(directionsUrl({ lat: -6.2, lng: 106.816666 })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=-6.2%2C106.816666',
    )
    expect(directionsUrl({ lat: -6.2, lng: 106.816666, googlePlaceId: '' })).not.toContain(
      'place_id',
    )
    expect(directionsUrl({ lat: -6.2, lng: 106.816666, googlePlaceId: null })).not.toContain(
      'place_id',
    )
  })

  it('adds destination_place_id when a Place ID exists', () => {
    expect(directionsUrl({ lat: -6.2, lng: 106.816666, googlePlaceId: 'ChIJabc' })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=-6.2%2C106.816666&destination_place_id=ChIJabc',
    )
  })

  it('builds the search url with query_place_id', () => {
    expect(searchUrl({ lat: -6.2, lng: 106.816666 })).toBe(
      'https://www.google.com/maps/search/?api=1&query=-6.2%2C106.816666',
    )
    expect(searchUrl({ lat: -6.2, lng: 106.816666, googlePlaceId: 'ChIJabc' })).toBe(
      'https://www.google.com/maps/search/?api=1&query=-6.2%2C106.816666&query_place_id=ChIJabc',
    )
  })

  it('keeps negative coordinates intact', () => {
    expect(directionsUrl({ lat: -7.25, lng: 112.75 })).toContain('destination=-7.25%2C112.75')
  })
})
