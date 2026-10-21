import { describe, expect, it } from 'vitest'
import { toTestimonialDto } from './testimonials.mapper.js'
import type { TestimonialRow } from './testimonials.repository.js'

const row: TestimonialRow = {
  id: '0192f3a4-5b6c-7d8e-9f01-23456789abcd',
  customerName: 'Sari',
  customerLabel: 'Pelanggan setia',
  rating: 5,
  content: 'Bersih dan wangi',
  avatar: null,
  service: { name: 'Cuci Setrika', slug: 'cuci-setrika', isActive: true },
}

describe('toTestimonialDto', () => {
  it('maps the public fields', () => {
    expect(toTestimonialDto(row)).toEqual({
      id: row.id,
      customerName: 'Sari',
      customerLabel: 'Pelanggan setia',
      rating: 5,
      content: 'Bersih dan wangi',
      avatar: null,
      service: { name: 'Cuci Setrika', slug: 'cuci-setrika' },
    })
  })

  it('hides a service that is no longer public', () => {
    expect(
      toTestimonialDto({ ...row, service: { name: 'X', slug: 'x', isActive: false } }).service,
    ).toBeNull()
  })

  it('allows a testimonial without a service', () => {
    expect(toTestimonialDto({ ...row, service: null }).service).toBeNull()
  })
})
