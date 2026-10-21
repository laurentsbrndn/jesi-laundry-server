import { describe, expect, it } from 'vitest'
import {
  createRegisterMediaBody,
  listMediaQuery,
  mediaParams,
  updateMediaBody,
} from './media.schema.js'

const register = createRegisterMediaBody('jesi-laundry')

describe('register media body', () => {
  it.each(['jesi-laundry/abc123', 'jesi-laundry/sub/folder/file_name-1.v2', 'jesi-laundry/a'])(
    'accepts %s',
    (publicId) => {
      expect(register.parse({ publicId })).toEqual({ publicId })
    },
  )

  it.each([
    ['outside the upload folder', 'other-folder/abc'],
    ['the folder name only', 'jesi-laundry'],
    ['a look-alike prefix', 'jesi-laundry-evil/abc'],
    ['no folder at all', 'abc123'],
    ['path traversal', 'jesi-laundry/../secret'],
    ['a double slash', 'jesi-laundry//abc'],
    ['a trailing slash', 'jesi-laundry/abc/'],
    ['a leading slash', '/jesi-laundry/abc'],
    ['spaces', 'jesi-laundry/a b'],
    ['a query string', 'jesi-laundry/abc?x=1'],
    ['unicode', 'jesi-laundry/аbc'],
    ['an empty string', ''],
    ['more than 255 characters', `jesi-laundry/${'a'.repeat(250)}`],
  ])('rejects a public id with %s', (_case, publicId) => {
    expect(register.safeParse({ publicId }).success).toBe(false)
  })

  it('works with a nested configured folder', () => {
    const nested = createRegisterMediaBody('team/uploads')

    expect(nested.safeParse({ publicId: 'team/uploads/x' }).success).toBe(true)
    expect(nested.safeParse({ publicId: 'team/x' }).success).toBe(false)
  })

  it('normalizes alt text and treats empty as null', () => {
    expect(
      register.parse({ publicId: 'jesi-laundry/a', altText: '  Toko   depan\n' }).altText,
    ).toBe('Toko depan')
    expect(register.parse({ publicId: 'jesi-laundry/a', altText: '   ' }).altText).toBeNull()
    expect(register.parse({ publicId: 'jesi-laundry/a', altText: null }).altText).toBeNull()
    expect(
      register.safeParse({ publicId: 'jesi-laundry/a', altText: 'x'.repeat(201) }).success,
    ).toBe(false)
  })

  it('strips everything the client must not set', () => {
    const parsed = register.parse({
      publicId: 'jesi-laundry/a',
      url: 'https://evil.example/x.jpg',
      width: 1,
      height: 1,
      bytes: 1,
      format: 'png',
      uploadedById: 'someone',
    })

    expect(Object.keys(parsed)).toEqual(['publicId'])
  })
})

describe('update media body', () => {
  it('accepts a string or null and clears on empty', () => {
    expect(updateMediaBody.parse({ altText: 'Teks baru' })).toEqual({ altText: 'Teks baru' })
    expect(updateMediaBody.parse({ altText: null })).toEqual({ altText: null })
    expect(updateMediaBody.parse({ altText: '' })).toEqual({ altText: null })
  })

  it.each([{}, { altText: 123 }, { altText: 'x'.repeat(201) }])('rejects %j', (body) => {
    expect(updateMediaBody.safeParse(body).success).toBe(false)
  })

  it('ignores other fields', () => {
    expect(Object.keys(updateMediaBody.parse({ altText: 'a', url: 'x', publicId: 'y' }))).toEqual([
      'altText',
    ])
  })
})

describe('other media inputs', () => {
  it('requires a UUID id', () => {
    expect(mediaParams.safeParse({ id: '0192f3a4-5b6c-7d8e-9f01-23456789abcd' }).success).toBe(true)
    expect(mediaParams.safeParse({ id: 'nope' }).success).toBe(false)
  })

  it('parses the list query with pagination defaults', () => {
    expect(listMediaQuery.parse({ q: ' toko ' })).toEqual({ page: 1, pageSize: 20, q: 'toko' })
    expect(listMediaQuery.safeParse({ pageSize: '101' }).success).toBe(false)
    expect(listMediaQuery.safeParse({ q: '' }).success).toBe(false)
  })
})
