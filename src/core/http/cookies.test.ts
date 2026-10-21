import { describe, expect, it } from 'vitest'
import { parseCookies } from './cookies.js'

const entries = (header: string | undefined) => [...parseCookies(header)]

describe('parseCookies', () => {
  it.each([undefined, ''])('returns an empty map for %j', (header) => {
    expect(parseCookies(header).size).toBe(0)
  })

  it('parses a single cookie', () => {
    expect(entries('jl_session=abc123')).toEqual([['jl_session', 'abc123']])
  })

  it('parses many cookies and tolerates whitespace around names and values', () => {
    expect(entries('a=1;  b = 2 ;c=3;   jl_session=tok')).toEqual([
      ['a', '1'],
      ['b', '2'],
      ['c', '3'],
      ['jl_session', 'tok'],
    ])
  })

  it('decodes percent-encoded values', () => {
    expect(entries('name=Sari%20Dewi; path=%2Fapi%2Fv1')).toEqual([
      ['name', 'Sari Dewi'],
      ['path', '/api/v1'],
    ])
  })

  it('keeps values with invalid percent-encoding as they are instead of throwing', () => {
    expect(entries('bad=%E0%A4%A; worse=%')).toEqual([
      ['bad', '%E0%A4%A'],
      ['worse', '%'],
    ])
  })

  it('removes surrounding double quotes', () => {
    expect(entries('a="quoted value"; b="; c=""')).toEqual([
      ['a', 'quoted value'],
      ['b', '"'],
      ['c', ''],
    ])
  })

  it('lets the first occurrence of a duplicate name win', () => {
    expect(entries('jl_session=first; jl_session=second')).toEqual([['jl_session', 'first']])
  })

  it('keeps "=" inside values (base64 padding, tokens)', () => {
    expect(entries('token=abc==; other=x=y')).toEqual([
      ['token', 'abc=='],
      ['other', 'x=y'],
    ])
  })

  it.each([
    ['no equals sign', 'justaname'],
    ['an empty name', '=value'],
    ['stray separators', ';;; ;'],
    ['only whitespace', '   '],
    ['only an equals sign', '='],
  ])('skips malformed input: %s', (_case, header) => {
    expect(parseCookies(header).size).toBe(0)
  })

  it('skips malformed pairs but keeps the valid ones around them', () => {
    expect(entries('junk; a=1;; =x; b=2; also junk')).toEqual([
      ['a', '1'],
      ['b', '2'],
    ])
  })

  it('is safe against prototype pollution names', () => {
    const cookies = parseCookies('__proto__=x; constructor=y; toString=z')

    expect(cookies.get('__proto__')).toBe('x')
    expect(cookies.get('constructor')).toBe('y')
    expect(({} as Record<string, unknown>).x).toBeUndefined()
  })

  it('ignores everything past 8 KiB and does not throw on very long headers', () => {
    const header = `a=1; ${'x'.repeat(20_000)}=2; late=3`

    expect(() => parseCookies(header)).not.toThrow()
    expect(parseCookies(header).get('a')).toBe('1')
    expect(parseCookies(header).has('late')).toBe(false)
  })
})
