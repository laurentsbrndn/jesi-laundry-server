import { describe, expect, it } from 'vitest'
import {
  createTestimonialBody,
  listTestimonialsQuery,
  updateTestimonialBody,
  updateTestimonialStatusBody,
} from './testimonials.admin.schema.js'

const valid = { customerName: ' Sari   Dewi ', rating: 5, content: 'Bersih dan wangi.' }

describe('testimonial bodies', () => {
  it('defaults to APPROVED and not featured, and normalizes text', () => {
    expect(createTestimonialBody.parse(valid)).toEqual({
      customerName: 'Sari Dewi',
      rating: 5,
      content: 'Bersih dan wangi.',
      isFeatured: false,
      status: 'APPROVED',
    })
  })

  it('accepts another initial status and keeps content line breaks', () => {
    const parsed = createTestimonialBody.parse({ ...valid, status: 'PENDING', content: 'a\r\nb' })
    expect(parsed).toMatchObject({ status: 'PENDING', content: 'a\nb' })
  })

  it.each([
    ['rating 0', { rating: 0 }],
    ['rating 6', { rating: 6 }],
    ['rating 4.5', { rating: 4.5 }],
    ['a one-letter name', { customerName: 'S' }],
    ['empty content', { content: ' ' }],
    ['1001-letter content', { content: 'x'.repeat(1001) }],
    ['a 101-letter label', { customerLabel: 'x'.repeat(101) }],
    ['an unknown status', { status: 'DONE' }],
    ['a non-UUID service', { serviceId: 'abc' }],
    ['a non-UUID avatar', { avatarId: 'abc' }],
  ])('rejects %s', (_case, override) => {
    expect(createTestimonialBody.safeParse({ ...valid, ...override }).success).toBe(false)
  })

  it('clears optional fields on update, and does not accept status there', () => {
    expect(
      updateTestimonialBody.parse({ customerLabel: null, avatarId: '', serviceId: null }),
    ).toEqual({ customerLabel: null, avatarId: null, serviceId: null })
    expect(updateTestimonialBody.safeParse({ status: 'APPROVED' }).success).toBe(false)
    expect(updateTestimonialBody.safeParse({}).success).toBe(false)
  })

  it('validates the status body and list filters', () => {
    expect(updateTestimonialStatusBody.parse({ status: 'REJECTED' })).toEqual({
      status: 'REJECTED',
    })
    expect(updateTestimonialStatusBody.safeParse({ status: 'rejected' }).success).toBe(false)
    expect(listTestimonialsQuery.parse({ status: 'PENDING', isFeatured: 'true' })).toMatchObject({
      status: 'PENDING',
      isFeatured: true,
    })
    expect(listTestimonialsQuery.safeParse({ status: 'x' }).success).toBe(false)
  })
})
