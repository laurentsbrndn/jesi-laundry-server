import { describe, expect, it } from 'vitest'
import {
  createOutletBody,
  createServiceAreaBody,
  listOutletsQuery,
  operatingHoursBody,
  updateOutletBody,
  updateServiceAreaBody,
} from './outlets.admin.schema.js'

const validOutlet = {
  name: '  Jesi   Laundry Pusat ',
  addressLine: 'Jl. Contoh No. 1',
  district: 'Kecamatan Contoh',
  city: 'Jakarta',
  province: 'DKI Jakarta',
  latitude: -6.2,
  longitude: 106.816666,
}

describe('create outlet body', () => {
  it('applies defaults, normalizes text, and leaves the slug to the service', () => {
    expect(createOutletBody.parse(validOutlet)).toEqual({
      ...validOutlet,
      name: 'Jesi Laundry Pusat',
      isActive: true,
    })
  })

  it('accepts and normalizes the optional fields', () => {
    const parsed = createOutletBody.parse({
      ...validOutlet,
      slug: 'jesi-pusat',
      village: ' Kelurahan A ',
      postalCode: '10110',
      googlePlaceId: 'ChIJabc_123-xyz',
      googleMapsUrl: 'https://maps.app.goo.gl/AbC123',
      phone: '(021) 555 0123',
      whatsappNumber: '0812-3456-7890',
      photoId: '0192f3a4-5b6c-7d8e-9f01-23456789abcd',
      isActive: false,
    })

    expect(parsed).toMatchObject({
      slug: 'jesi-pusat',
      village: 'Kelurahan A',
      phone: '+62215550123',
      whatsappNumber: '+6281234567890',
      isActive: false,
    })
  })

  it('does not accept isPrimary, sortOrder, or id from the client', () => {
    const parsed = createOutletBody.parse({
      ...validOutlet,
      isPrimary: true,
      sortOrder: 9,
      id: 'x',
    })

    expect(parsed).not.toHaveProperty('isPrimary')
    expect(parsed).not.toHaveProperty('sortOrder')
    expect(parsed).not.toHaveProperty('id')
  })

  it.each([
    ['a missing address', { addressLine: undefined }],
    ['a missing city', { city: undefined }],
    ['a missing latitude', { latitude: undefined }],
    ['a one-character name', { name: 'J' }],
    ['latitude above 90', { latitude: 90.5 }],
    ['latitude below -90', { latitude: -91 }],
    ['longitude above 180', { longitude: 181 }],
    ['longitude below -180', { longitude: -180.1 }],
    ['text coordinates', { latitude: '-6.2' }],
    ['non-finite coordinates', { longitude: Number.POSITIVE_INFINITY }],
    ['a 4-digit postal code', { postalCode: '1011' }],
    ['a postal code with letters', { postalCode: '1011A' }],
    ['a Place ID with spaces', { googlePlaceId: 'Ch IJ' }],
    ['a Maps link on another site', { googleMapsUrl: 'https://example.com/maps/x' }],
    ['a non-https Maps link', { googleMapsUrl: 'http://maps.google.com/?q=1,1' }],
    ['an invalid phone', { phone: '123' }],
    ['a slug with capitals', { slug: 'Jesi-Pusat' }],
    ['a slug over 120 characters', { slug: 'a'.repeat(121) }],
    ['a non-UUID photo id', { photoId: 'photo' }],
  ])('rejects %s', (_case, override) => {
    expect(createOutletBody.safeParse({ ...validOutlet, ...override }).success).toBe(false)
  })
})

describe('update outlet body', () => {
  it('accepts any single field and clears optional ones with null or empty', () => {
    expect(updateOutletBody.parse({ city: 'Bandung' })).toEqual({ city: 'Bandung' })
    expect(
      updateOutletBody.parse({
        village: null,
        postalCode: '',
        googleMapsUrl: '',
        phone: null,
        photoId: null,
      }),
    ).toEqual({ village: null, postalCode: null, googleMapsUrl: null, phone: null, photoId: null })
  })

  it('requires at least one field and never changes isPrimary', () => {
    expect(updateOutletBody.safeParse({}).success).toBe(false)
    expect(updateOutletBody.safeParse({ isPrimary: true }).success).toBe(false)
  })

  it('does not allow clearing required fields', () => {
    for (const field of [
      'name',
      'addressLine',
      'district',
      'city',
      'province',
      'latitude',
      'longitude',
    ]) {
      expect(updateOutletBody.safeParse({ [field]: null }).success, field).toBe(false)
    }
  })
})

describe('operating hours body', () => {
  const week = (override: (day: number) => object = () => ({})) =>
    Array.from({ length: 7 }, (_v, index) => ({
      dayOfWeek: index + 1,
      isClosed: false,
      opensAt: '07:00',
      closesAt: '21:00',
      ...override(index + 1),
    }))

  it('turns the seven days into minutes, sorted by day', () => {
    const body = operatingHoursBody.parse({
      hours: week((day) => (day === 7 ? { opensAt: '08:00', closesAt: '17:00' } : {})),
    })

    expect(body.hours).toHaveLength(7)
    expect(body.hours[0]).toEqual({
      dayOfWeek: 1,
      isClosed: false,
      opensAtMinute: 420,
      closesAtMinute: 1260,
    })
    expect(body.hours[6]).toEqual({
      dayOfWeek: 7,
      isClosed: false,
      opensAtMinute: 480,
      closesAtMinute: 1020,
    })
  })

  it('accepts closed days without times and sorts shuffled input', () => {
    const shuffled = [
      ...week((day) =>
        day === 7 ? { isClosed: true, opensAt: undefined, closesAt: undefined } : {},
      ),
    ].reverse()
    const cleaned = shuffled.map((entry) =>
      entry.isClosed ? { dayOfWeek: entry.dayOfWeek, isClosed: true } : entry,
    )

    const body = operatingHoursBody.parse({ hours: cleaned })

    expect(body.hours.map((entry) => entry.dayOfWeek)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(body.hours[6]).toEqual({
      dayOfWeek: 7,
      isClosed: true,
      opensAtMinute: null,
      closesAtMinute: null,
    })
  })

  it('accepts 23:59 as the latest closing time', () => {
    expect(
      operatingHoursBody.safeParse({ hours: week(() => ({ closesAt: '23:59' })) }).success,
    ).toBe(true)
  })

  const rejected: [string, unknown][] = [
    ['six days', { hours: week().slice(0, 6) }],
    ['eight days', { hours: [...week(), { dayOfWeek: 1, isClosed: true }] }],
    ['a repeated day', { hours: week((day) => (day === 7 ? { dayOfWeek: 6 } : {})) }],
    ['day 0', { hours: week((day) => (day === 1 ? { dayOfWeek: 0 } : {})) }],
    ['day 8', { hours: week((day) => (day === 7 ? { dayOfWeek: 8 } : {})) }],
    [
      'closing before opening',
      { hours: week((day) => (day === 3 ? { opensAt: '21:00', closesAt: '07:00' } : {})) },
    ],
    [
      'closing equal to opening',
      { hours: week((day) => (day === 3 ? { closesAt: '07:00' } : {})) },
    ],
    ['24:00', { hours: week(() => ({ closesAt: '24:00' })) }],
    ['a bad time format', { hours: week(() => ({ opensAt: '7am' })) }],
    [
      'an open day without times',
      { hours: week((day) => (day === 2 ? { opensAt: undefined, closesAt: undefined } : {})) },
    ],
    [
      'a closed day that still has times',
      { hours: week((day) => (day === 7 ? { isClosed: true } : {})) },
    ],
    ['a non-boolean isClosed', { hours: week((day) => (day === 1 ? { isClosed: 'no' } : {})) }],
    ['a bare array', week()],
    ['no body', {}],
  ]
  it.each(rejected)('rejects %s', (_case, body) => {
    expect(operatingHoursBody.safeParse(body).success).toBe(false)
  })
})

describe('service area bodies', () => {
  it('applies defaults and normalizes the name', () => {
    expect(createServiceAreaBody.parse({ name: '  Kelurahan   A ' })).toEqual({
      name: 'Kelurahan A',
      deliveryFee: 0,
      isActive: true,
    })
  })

  it('accepts fees and clears the free-delivery minimum with null', () => {
    expect(
      createServiceAreaBody.parse({ name: 'Area', deliveryFee: 5000, freeDeliveryMinOrder: 50000 }),
    ).toMatchObject({
      deliveryFee: 5000,
      freeDeliveryMinOrder: 50000,
    })
    expect(updateServiceAreaBody.parse({ freeDeliveryMinOrder: null })).toEqual({
      freeDeliveryMinOrder: null,
    })
  })

  it.each([
    ['a one-character name', { name: 'A' }],
    ['a negative fee', { name: 'Area', deliveryFee: -1 }],
    ['a fractional fee', { name: 'Area', deliveryFee: 5000.5 }],
    ['a fee above 100 million', { name: 'Area', deliveryFee: 100_000_001 }],
    ['a text fee', { name: 'Area', deliveryFee: '5000' }],
    ['a negative minimum', { name: 'Area', freeDeliveryMinOrder: -5 }],
  ])('rejects %s', (_case, body) => {
    expect(createServiceAreaBody.safeParse(body).success).toBe(false)
  })

  it('requires a change on update and ignores the outlet id', () => {
    expect(updateServiceAreaBody.safeParse({}).success).toBe(false)
    expect(
      Object.keys(updateServiceAreaBody.parse({ name: 'Area', outletId: 'x', sortOrder: 3 })),
    ).toEqual(['name'])
  })
})

describe('list outlets query', () => {
  it('parses filters with pagination defaults', () => {
    expect(listOutletsQuery.parse({ q: ' pusat ', isActive: 'false' })).toEqual({
      page: 1,
      pageSize: 20,
      q: 'pusat',
      isActive: false,
    })
    expect(listOutletsQuery.safeParse({ isActive: 'maybe' }).success).toBe(false)
  })
})
