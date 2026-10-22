import { describe, expect, it } from 'vitest'
import type { BusinessProfileDto } from '../business-profile/index.js'
import type { OutletDto } from '../outlets/index.js'
import { buildStructuredData } from './structured-data.js'

const profile: BusinessProfileDto = {
  name: 'Jesi Laundry',
  legalName: null,
  tagline: null,
  about: null,
  phone: null,
  email: 'halo@jesi.id',
  whatsappNumber: '+6281200000000',
  whatsappUrl: 'https://wa.me/6281200000000',
  social: {
    instagramUrl: 'https://instagram.com/jesi',
    tiktokUrl: null,
    facebookUrl: '',
    googleBusinessUrl: null,
  },
  foundedYear: null,
  timezone: 'Asia/Jakarta',
  seo: { title: null, description: null },
  logo: { url: 'https://img/logo.png', width: 100, height: 100, altText: null },
  ogImage: null,
  fallback: false,
}

const outlet: OutletDto = {
  name: 'Pusat',
  slug: 'pusat',
  isPrimary: true,
  address: {
    line: 'Jl. Contoh No. 1',
    village: 'Kel. A',
    district: 'Kec. B',
    city: 'Jakarta',
    province: 'DKI Jakarta',
    postalCode: '10110',
    full: 'x',
  },
  location: {
    lat: -6.2,
    lng: 106.8,
    googlePlaceId: null,
    googleMapsUrl: null,
    directionsUrl: 'd',
    searchUrl: 'https://www.google.com/maps/search/?api=1&query=-6.2%2C106.8',
  },
  contact: { phone: '+62215550000', whatsappUrl: null },
  timezone: 'Asia/Jakarta',
  operatingHours: [
    { dayOfWeek: 1, isClosed: false, opensAt: '07:00', closesAt: '21:00' },
    { dayOfWeek: 7, isClosed: true, opensAt: null, closesAt: null },
  ],
  photo: { url: 'https://img/shop.jpg', width: 800, height: 600, altText: null },
  fallback: false,
}

const input = {
  profile,
  outlet,
  siteUrl: 'https://jesi.vercel.app',
  priceRange: { min: 5000, max: 45000 },
}

describe('buildStructuredData', () => {
  it('builds a DryCleaningOrLaundry document', () => {
    const data = buildStructuredData(input)

    expect(data).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'DryCleaningOrLaundry',
      name: 'Jesi Laundry',
      url: 'https://jesi.vercel.app',
      logo: 'https://img/logo.png',
      image: 'https://img/shop.jpg',
      telephone: '+62215550000',
      email: 'halo@jesi.id',
      priceRange: 'Rp5.000 - Rp45.000',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Jl. Contoh No. 1',
        addressLocality: 'Kel. A',
        addressRegion: 'DKI Jakarta',
        postalCode: '10110',
        addressCountry: 'ID',
      },
      geo: { '@type': 'GeoCoordinates', latitude: -6.2, longitude: 106.8 },
    })
  })

  it('lists open days only, with weekday names and HH:mm', () => {
    const { openingHoursSpecification } = buildStructuredData(input)

    expect(openingHoursSpecification).toEqual([
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'Monday',
        opens: '07:00',
        closes: '21:00',
      },
    ])
  })

  it('keeps only non-empty social links in sameAs', () => {
    expect(buildStructuredData(input).sameAs).toEqual(['https://instagram.com/jesi'])
  })

  it('omits sameAs, priceRange, and location data when there is nothing to say', () => {
    const data = buildStructuredData({
      profile: { ...profile, social: { ...profile.social, instagramUrl: null }, logo: null },
      outlet: null,
      siteUrl: 'https://jesi.vercel.app',
      priceRange: null,
    })

    for (const key of [
      'sameAs',
      'priceRange',
      'address',
      'geo',
      'openingHoursSpecification',
      'logo',
      'image',
    ]) {
      expect(data).not.toHaveProperty(key)
    }
    expect(data.telephone).toBe('+6281200000000')
  })

  it('shows a single price when min equals max', () => {
    expect(buildStructuredData({ ...input, priceRange: { min: 6000, max: 6000 } }).priceRange).toBe(
      'Rp6.000',
    )
  })
})
