import { describe, expect, it } from 'vitest'
import { toTestimonialDto } from './testimonials.mapper.js'
import type { TestimonialRow } from './testimonials.repository.js'

const row: TestimonialRow = {
  id: '0192f3a4-5b6c-7d8e-9f01-23456789abcd',
  customerName: 'Sari',
  rating: 5,
  translations: [
    { locale: 'id', customerLabel: 'Pelanggan setia', content: 'Bersih dan wangi' },
    { locale: 'en', customerLabel: 'Loyal customer', content: 'Clean and fresh' },
  ],
  avatar: null,
  service: {
    slug: 'cuci-setrika',
    isActive: true,
    translations: [
      { locale: 'id', name: 'Cuci Setrika' },
      { locale: 'en', name: 'Wash and Iron' },
    ],
  },
}

describe('toTestimonialDto', () => {
  it('maps the public fields', () => {
    expect(toTestimonialDto(row, 'id')).toEqual({
      id: row.id,
      customerName: 'Sari',
      customerLabel: 'Pelanggan setia',
      rating: 5,
      content: 'Bersih dan wangi',
      avatar: null,
      service: { name: 'Cuci Setrika', slug: 'cuci-setrika' },
      fallback: false,
    })
  })

  it('shows the requested language', () => {
    expect(toTestimonialDto(row, 'en')).toMatchObject({
      customerLabel: 'Loyal customer',
      content: 'Clean and fresh',
      service: { name: 'Wash and Iron', slug: 'cuci-setrika' },
      fallback: false,
    })
  })

  it('falls back to the default language and says so', () => {
    const onlyDefault = { ...row, translations: [row.translations[0]] } as TestimonialRow

    expect(toTestimonialDto(onlyDefault, 'en')).toMatchObject({
      content: 'Bersih dan wangi',
      service: { name: 'Wash and Iron' },
      fallback: true,
    })
  })

  it('hides a service that is no longer public', () => {
    expect(
      toTestimonialDto({ ...row, service: { slug: 'x', isActive: false, translations: [] } }, 'id')
        .service,
    ).toBeNull()
  })

  it('allows a testimonial without a service', () => {
    expect(toTestimonialDto({ ...row, service: null }, 'id').service).toBeNull()
  })
})
