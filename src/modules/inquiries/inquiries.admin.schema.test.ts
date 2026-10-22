import { describe, expect, it } from 'vitest'
import { listInquiriesQuery, updateInquiryBody } from './inquiries.admin.schema.js'

const ID = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

describe('list inquiries query', () => {
  it('applies the pagination defaults and accepts every filter', () => {
    expect(listInquiriesQuery.parse({})).toMatchObject({ page: 1, pageSize: 20 })
    expect(
      listInquiriesQuery.parse({
        status: 'NEW',
        type: 'PICKUP_REQUEST',
        serviceId: ID,
        outletId: ID,
        q: ' Sari ',
      }),
    ).toMatchObject({
      status: 'NEW',
      type: 'PICKUP_REQUEST',
      serviceId: ID,
      outletId: ID,
      q: 'Sari',
    })
  })

  it.each([
    ['an unknown status', { status: 'DONE' }],
    ['a lowercase status', { status: 'new' }],
    ['an unknown type', { type: 'OTHER' }],
    ['a non-UUID service', { serviceId: 'abc' }],
    ['a non-UUID outlet', { outletId: 'abc' }],
    ['a 101-letter search', { q: 'x'.repeat(101) }],
    ['a date that does not exist', { from: '2026-02-30' }],
    ['a date-time without an offset', { from: '2026-10-01T00:00:00' }],
    ['a free-form date', { to: 'yesterday' }],
  ])('rejects %s', (_case, query) => {
    expect(listInquiriesQuery.safeParse(query).success).toBe(false)
  })

  it('reads plain dates as days in Asia/Jakarta, with "to" covering the whole day', () => {
    const parsed = listInquiriesQuery.parse({ from: '2026-10-01', to: '2026-10-31' })

    expect(parsed.from?.toISOString()).toBe('2026-09-30T17:00:00.000Z')
    expect(parsed.to?.toISOString()).toBe('2026-10-31T16:59:59.999Z')
  })

  it('accepts date-times with an offset as they are', () => {
    const parsed = listInquiriesQuery.parse({
      from: '2026-10-01T08:00:00+07:00',
      to: '2026-10-01T09:00:00Z',
    })

    expect(parsed.from?.toISOString()).toBe('2026-10-01T01:00:00.000Z')
    expect(parsed.to?.toISOString()).toBe('2026-10-01T09:00:00.000Z')
  })

  it('refuses a "from" after the "to", and allows the same day', () => {
    expect(listInquiriesQuery.safeParse({ from: '2026-11-01', to: '2026-10-01' }).success).toBe(
      false,
    )
    expect(listInquiriesQuery.safeParse({ from: '2026-10-01', to: '2026-10-01' }).success).toBe(
      true,
    )
  })
})

describe('update inquiry body', () => {
  it('accepts a status, a note, or both', () => {
    expect(updateInquiryBody.parse({ status: 'CONTACTED' })).toEqual({ status: 'CONTACTED' })
    expect(updateInquiryBody.parse({ adminNote: '  Sudah  dihubungi ' })).toEqual({
      adminNote: 'Sudah dihubungi',
    })
    expect(updateInquiryBody.parse({ status: 'CLOSED', adminNote: 'Selesai' })).toEqual({
      status: 'CLOSED',
      adminNote: 'Selesai',
    })
  })

  it('clears the note with null or an empty string', () => {
    expect(updateInquiryBody.parse({ adminNote: null })).toEqual({ adminNote: null })
    expect(updateInquiryBody.parse({ adminNote: '  ' })).toEqual({ adminNote: null })
  })

  it.each([
    ['an empty body', {}],
    ['an unknown status', { status: 'DONE' }],
    ['a 1001-letter note', { adminNote: 'x'.repeat(1001) }],
    ['only fields the visitor wrote', { name: 'Budi', message: 'Ubah pesan', phone: '+6281' }],
  ])('rejects %s', (_case, body) => {
    expect(updateInquiryBody.safeParse(body).success).toBe(false)
  })
})
