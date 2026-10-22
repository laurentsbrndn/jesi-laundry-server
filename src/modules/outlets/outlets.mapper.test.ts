import { describe, expect, it } from 'vitest'
import { toOutletDetailDto, toOutletDto } from './outlets.mapper.js'
import type { OutletDetailRow, OutletRow } from './outlets.repository.js'

const defaults = {
  whatsappNumber: '+6281200000000',
  whatsappGreeting: 'Halo Jesi',
  timezone: 'Asia/Jakarta',
  fallback: false,
}

function outletRow(overrides: Partial<OutletRow> = {}): OutletRow {
  return {
    name: 'Jesi Laundry Pusat',
    slug: 'jesi-laundry-pusat',
    addressLine: 'Jl. Contoh No. 1',
    village: null,
    district: 'Kecamatan Contoh',
    city: 'Jakarta',
    province: 'DKI Jakarta',
    postalCode: '10110',
    latitude: -6.2,
    longitude: 106.816666,
    googlePlaceId: 'ChIJabc',
    googleMapsUrl: 'https://maps.app.goo.gl/x',
    phone: '+62215550000',
    whatsappNumber: null,
    isPrimary: true,
    photo: { url: 'https://img/x.jpg', width: 800, height: 600, altText: 'Toko' },
    operatingHours: [
      { dayOfWeek: 1, isClosed: false, opensAtMinute: 420, closesAtMinute: 1260 },
      { dayOfWeek: 7, isClosed: true, opensAtMinute: null, closesAtMinute: null },
    ],
    ...overrides,
  }
}

describe('toOutletDto', () => {
  it('maps address, location, contact, hours, and photo', () => {
    const dto = toOutletDto(outletRow(), defaults)

    expect(dto.address.full).toBe('Jl. Contoh No. 1, Kecamatan Contoh, Jakarta, DKI Jakarta 10110')
    expect(dto.location).toEqual({
      lat: -6.2,
      lng: 106.816666,
      googlePlaceId: 'ChIJabc',
      googleMapsUrl: 'https://maps.app.goo.gl/x',
      directionsUrl:
        'https://www.google.com/maps/dir/?api=1&destination=-6.2%2C106.816666&destination_place_id=ChIJabc',
      searchUrl:
        'https://www.google.com/maps/search/?api=1&query=-6.2%2C106.816666&query_place_id=ChIJabc',
    })
    expect(dto.timezone).toBe('Asia/Jakarta')
    expect(dto.photo).toEqual({
      url: 'https://img/x.jpg',
      width: 800,
      height: 600,
      altText: 'Toko',
    })
  })

  it('formats hours as HH:mm and leaves closed days without times', () => {
    const { operatingHours } = toOutletDto(outletRow(), defaults)

    expect(operatingHours).toEqual([
      { dayOfWeek: 1, isClosed: false, opensAt: '07:00', closesAt: '21:00' },
      { dayOfWeek: 7, isClosed: true, opensAt: null, closesAt: null },
    ])
  })

  it('falls back to the business WhatsApp number and greeting', () => {
    expect(toOutletDto(outletRow(), defaults).contact.whatsappUrl).toBe(
      'https://wa.me/6281200000000?text=Halo%20Jesi',
    )
  })

  it('prefers the outlet WhatsApp number', () => {
    const dto = toOutletDto(outletRow({ whatsappNumber: '+6281399999999' }), defaults)

    expect(dto.contact.whatsappUrl).toBe('https://wa.me/6281399999999?text=Halo%20Jesi')
  })

  it('has no WhatsApp url when no number exists anywhere', () => {
    const dto = toOutletDto(outletRow(), { ...defaults, whatsappNumber: null })

    expect(dto.contact.whatsappUrl).toBeNull()
  })

  it('does not leak internal columns', () => {
    const dto = toOutletDto(outletRow(), defaults) as unknown as Record<string, unknown>

    for (const key of ['id', 'sortOrder', 'isActive', 'createdAt', 'updatedAt']) {
      expect(dto).not.toHaveProperty(key)
    }
  })
})

describe('toOutletDetailDto', () => {
  it('adds service areas', () => {
    const row: OutletDetailRow = {
      ...outletRow(),
      serviceAreas: [{ name: 'Kelurahan A', deliveryFee: 5000, freeDeliveryMinOrder: 50000 }],
    }

    expect(toOutletDetailDto(row, defaults).serviceAreas).toEqual([
      { name: 'Kelurahan A', deliveryFee: 5000, freeDeliveryMinOrder: 50000 },
    ])
  })
})
