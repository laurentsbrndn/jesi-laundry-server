import { describe, expect, it } from 'vitest'
import { createCreateInquiryBody } from './inquiries.schema.js'

const NOW = new Date('2026-10-21T03:00:00.000Z')
const DAY = 24 * 60 * 60 * 1000
const schema = createCreateInquiryBody(() => NOW)

const valid = { name: 'Sari Dewi', phone: '0812-3456-7890', message: 'Berapa harga cuci selimut?' }

describe('create inquiry body', () => {
  it('applies defaults and normalizes the phone number', () => {
    expect(schema.parse(valid)).toEqual({
      type: 'GENERAL',
      name: 'Sari Dewi',
      phone: '+6281234567890',
      message: 'Berapa harga cuci selimut?',
    })
  })

  it('trims text, collapses whitespace in names, and lowercases the email', () => {
    const parsed = schema.parse({
      ...valid,
      name: '  Sari   \n Dewi\t ',
      email: 'Sari.Dewi@Example.COM',
      message: '  Halo ya  ',
    })

    expect(parsed.name).toBe('Sari Dewi')
    expect(parsed.email).toBe('sari.dewi@example.com')
    expect(parsed.message).toBe('Halo ya')
  })

  it('removes control characters but keeps line breaks in the message', () => {
    const parsed = schema.parse({ ...valid, message: 'Baris satu\r\nBaris\u0000 dua\u0007' })

    expect(parsed.message).toBe('Baris satu\nBaris dua')
  })

  it('strips unknown and server-controlled keys', () => {
    const parsed = schema.parse({
      ...valid,
      status: 'CONVERTED',
      adminNote: 'x',
      handledById: '0192f3a4-5b6c-7d8e-9f01-23456789abcd',
      ipHash: 'a'.repeat(64),
      notifiedAt: NOW.toISOString(),
      id: 'custom',
    })

    expect(Object.keys(parsed).sort()).toEqual(['message', 'name', 'phone', 'type'])
  })

  it('keeps the honeypot and token fields for the service to inspect', () => {
    const parsed = schema.parse({ ...valid, website: 'http://spam.example', turnstileToken: 'tok' })

    expect(parsed.website).toBe('http://spam.example')
    expect(parsed.turnstileToken).toBe('tok')
  })

  it.each([
    ['a name shorter than 2 characters', { name: 'A' }],
    ['a name longer than 100 characters', { name: 'a'.repeat(101) }],
    ['a blank name', { name: '   ' }],
    ['an invalid phone', { phone: '12345' }],
    ['a foreign phone', { phone: '+14155550100' }],
    ['a message shorter than 5 characters', { message: 'hai' }],
    ['a message longer than 2000 characters', { message: 'x'.repeat(2001) }],
    ['an invalid email', { email: 'not-an-email' }],
    ['an unknown type', { type: 'SPAMMY' }],
    ['a malformed service slug', { serviceSlug: 'Bad Slug' }],
    ['an over-long Turnstile token', { turnstileToken: 'x'.repeat(2049) }],
    ['a non-string name', { name: 123 }],
  ])('rejects %s', (_case, override) => {
    expect(schema.safeParse({ ...valid, ...override }).success).toBe(false)
  })

  it('requires the pickup address for pickup requests only', () => {
    const missing = schema.safeParse({ ...valid, type: 'PICKUP_REQUEST' })

    expect(missing.success).toBe(false)
    expect(missing.error?.issues[0]?.path).toEqual(['pickupAddress'])
    expect(
      schema.safeParse({ ...valid, type: 'PICKUP_REQUEST', pickupAddress: 'Jl. Mawar 5' }).success,
    ).toBe(true)
    expect(schema.safeParse({ ...valid, type: 'GENERAL' }).success).toBe(true)
  })

  it('accepts a pickup time between now and 60 days ahead and stores it as a Date', () => {
    const parsed = schema.parse({
      ...valid,
      type: 'PICKUP_REQUEST',
      pickupAddress: 'Jl. Mawar 5',
      preferredPickupAt: new Date(NOW.getTime() + 2 * DAY).toISOString(),
    })

    expect(parsed.preferredPickupAt).toEqual(new Date(NOW.getTime() + 2 * DAY))
  })

  it('accepts timestamps with an offset', () => {
    const parsed = schema.parse({ ...valid, preferredPickupAt: '2026-10-25T09:00:00+07:00' })

    expect(parsed.preferredPickupAt?.toISOString()).toBe('2026-10-25T02:00:00.000Z')
  })

  it.each([
    ['in the past', new Date(NOW.getTime() - 1000).toISOString()],
    ['more than 60 days ahead', new Date(NOW.getTime() + 61 * DAY).toISOString()],
    ['not a datetime', 'besok pagi'],
    ['a date without a time', '2026-10-25'],
  ])('rejects a pickup time that is %s', (_case, preferredPickupAt) => {
    expect(schema.safeParse({ ...valid, preferredPickupAt }).success).toBe(false)
  })
})
