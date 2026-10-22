import { describe, expect, it } from 'vitest'
import { createGalleryItemBody, updateGalleryItemBody } from './gallery.admin.schema.js'

const MEDIA_ID = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

describe('gallery bodies', () => {
  it('defaults to published and normalizes the caption', () => {
    expect(createGalleryItemBody.parse({ mediaId: MEDIA_ID, caption: '  Mesin   cuci ' })).toEqual({
      mediaId: MEDIA_ID,
      caption: 'Mesin cuci',
      isPublished: true,
    })
  })

  it.each([
    ['no media id', {}],
    ['a non-UUID media id', { mediaId: 'abc' }],
    ['a 201-letter caption', { mediaId: MEDIA_ID, caption: 'x'.repeat(201) }],
  ])('rejects %s', (_case, body) => {
    expect(createGalleryItemBody.safeParse(body).success).toBe(false)
  })

  it('clears the caption and ignores a media id on update', () => {
    expect(updateGalleryItemBody.parse({ caption: '' })).toEqual({ caption: null })
    expect(updateGalleryItemBody.safeParse({ mediaId: MEDIA_ID }).success).toBe(false)
  })
})
