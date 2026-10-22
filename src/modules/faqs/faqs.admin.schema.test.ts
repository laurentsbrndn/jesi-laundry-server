import { describe, expect, it } from 'vitest'
import { createFaqBody, listFaqsQuery, updateFaqBody } from './faqs.admin.schema.js'

describe('FAQ bodies', () => {
  it('normalizes text, keeps answer line breaks, and defaults to published', () => {
    expect(
      createFaqBody.parse({
        translations: {
          id: { question: '  Apakah  ada   antar-jemput? ', answer: 'Ya.\r\nGratis.' },
        },
      }),
    ).toEqual({
      translations: { id: { question: 'Apakah ada antar-jemput?', answer: 'Ya.\nGratis.' } },
      isPublished: true,
    })
  })

  it('requires the default language, accepts more, and rejects an unsupported one', () => {
    const id = { question: 'Apakah buka?', answer: 'Ya' }
    const en = { question: 'Are you open?', answer: 'Yes' }

    expect(createFaqBody.safeParse({ translations: { en } }).success).toBe(false)
    expect(createFaqBody.safeParse({ translations: { id, en } }).success).toBe(true)
    expect(createFaqBody.safeParse({ translations: { id, fr: en } }).success).toBe(false)
    expect(updateFaqBody.safeParse({ translations: { en } }).success).toBe(true)
  })

  it.each([
    ['a 4-letter question', { question: 'Apa?', answer: 'Ya' }],
    ['a 301-letter question', { question: 'x'.repeat(301), answer: 'Ya' }],
    ['an empty answer', { question: 'Apakah buka?', answer: '  ' }],
    ['a 5001-letter answer', { question: 'Apakah buka?', answer: 'x'.repeat(5001) }],
  ])('rejects %s', (_case, text) => {
    expect(createFaqBody.safeParse({ translations: { id: text } }).success).toBe(false)
  })

  it('requires at least one field to update and parses list filters', () => {
    expect(updateFaqBody.safeParse({}).success).toBe(false)
    expect(updateFaqBody.parse({ isPublished: false })).toEqual({ isPublished: false })
    expect(listFaqsQuery.parse({ isPublished: 'false', q: 'jemput' })).toMatchObject({
      isPublished: false,
      q: 'jemput',
    })
  })
})
