import { describe, expect, it } from 'vitest'
import {
  createClientIpResolver,
  describeClientIpSources,
  getClientIp,
  type ClientIpSetting,
} from './client-ip.js'

type Request = Parameters<ReturnType<typeof createClientIpResolver>>[0]

function requestWith(headers: Record<string, string>, remoteAddress?: string): Request {
  return {
    get: (name: string) => headers[name.toLowerCase()],
    socket: { remoteAddress },
  } as unknown as Request
}

const CLIENT = '203.0.113.7'
const FORWARDED = '198.51.100.2'
const VERCEL = '192.0.2.99'
const SOCKET = '10.0.0.5'
const ALL_HEADERS = {
  'x-real-ip': CLIENT,
  'x-forwarded-for': `${FORWARDED}, 10.1.1.1`,
  'x-vercel-forwarded-for': VERCEL,
}

describe('createClientIpResolver: each setting reads exactly its own source', () => {
  it.each<[ClientIpSetting, string]>([
    ['auto', CLIENT],
    ['x-real-ip', CLIENT],
    ['x-forwarded-for', FORWARDED],
    ['x-vercel-forwarded-for', VERCEL],
    ['socket', SOCKET],
  ])('%s picks %s when every source is present', (setting, expected) => {
    expect(createClientIpResolver(setting)(requestWith(ALL_HEADERS, SOCKET))).toBe(expected)
  })
})

describe('createClientIpResolver: a missing header falls back to the socket, never to another header', () => {
  it.each<ClientIpSetting>(['x-real-ip', 'x-forwarded-for', 'x-vercel-forwarded-for'])(
    '%s with only the other headers present (which a visitor may have forged)',
    (setting) => {
      const others = Object.fromEntries(
        Object.entries(ALL_HEADERS).filter(([name]) => name !== setting),
      )

      expect(createClientIpResolver(setting)(requestWith(others, SOCKET))).toBe(SOCKET)
    },
  )

  it('returns "unknown" when there is no header and no socket address either', () => {
    for (const setting of [
      'auto',
      'x-real-ip',
      'x-forwarded-for',
      'x-vercel-forwarded-for',
      'socket',
    ] as const) {
      expect(createClientIpResolver(setting)(requestWith({}))).toBe('unknown')
    }
  })

  it('ignores blank headers', () => {
    expect(createClientIpResolver('x-real-ip')(requestWith({ 'x-real-ip': '   ' }, SOCKET))).toBe(
      SOCKET,
    )
  })
})

describe('createClientIpResolver: forged or malformed values are not used', () => {
  it.each([
    ['text', 'not-an-ip'],
    ['markup', '<script>alert(1)</script>'],
    ['an out-of-range address', '999.1.1.1'],
    ['an address with a port', '203.0.113.7:8080'],
    ['a list in a single-value header', '203.0.113.7, 198.51.100.2'],
    ['a very long string', '1'.repeat(300)],
    ['a path-like value', '../../etc/passwd'],
  ])('x-real-ip holding %s falls back to the socket', (_case, forged) => {
    expect(createClientIpResolver('x-real-ip')(requestWith({ 'x-real-ip': forged }, SOCKET))).toBe(
      SOCKET,
    )
  })

  it.each([
    ['x-forwarded-for', 'x-forwarded-for'],
    ['x-vercel-forwarded-for', 'x-vercel-forwarded-for'],
  ] as const)(
    '%s uses its first entry and does not search the rest of the list',
    (setting, header) => {
      const read = createClientIpResolver(setting)

      expect(read(requestWith({ [header]: `${CLIENT}, ${FORWARDED}` }, SOCKET))).toBe(CLIENT)
      expect(read(requestWith({ [header]: `forged, ${FORWARDED}` }, SOCKET))).toBe(SOCKET)
      expect(read(requestWith({ [header]: ` ${CLIENT} ` }, SOCKET))).toBe(CLIENT)
    },
  )

  it('accepts IPv6 addresses', () => {
    expect(
      createClientIpResolver('x-real-ip')(requestWith({ 'x-real-ip': '2001:db8::1' }, SOCKET)),
    ).toBe('2001:db8::1')
    expect(createClientIpResolver('socket')(requestWith({}, '::1'))).toBe('::1')
  })

  it('auto skips a forged x-real-ip and uses the next valid source', () => {
    const read = createClientIpResolver('auto')

    expect(read(requestWith({ 'x-real-ip': 'forged', 'x-forwarded-for': FORWARDED }, SOCKET))).toBe(
      FORWARDED,
    )
    expect(read(requestWith({ 'x-real-ip': 'forged', 'x-forwarded-for': 'forged' }, SOCKET))).toBe(
      SOCKET,
    )
  })

  it('socket ignores every header', () => {
    expect(createClientIpResolver('socket')(requestWith(ALL_HEADERS, SOCKET))).toBe(SOCKET)
  })
})

describe('getClientIp (the configured reader; "auto" in development and tests)', () => {
  it('keeps the behavior the rest of the code and the tests rely on', () => {
    expect(getClientIp(requestWith({ 'x-real-ip': CLIENT, 'x-forwarded-for': '1.1.1.1' }))).toBe(
      CLIENT,
    )
    expect(getClientIp(requestWith({ 'x-forwarded-for': `${FORWARDED}, 10.0.0.1` }))).toBe(
      FORWARDED,
    )
    expect(getClientIp(requestWith({}, '::1'))).toBe('::1')
    expect(getClientIp(requestWith({}))).toBe('unknown')
  })
})

describe('describeClientIpSources (for measuring on a Preview deployment)', () => {
  it('hashes what each source holds, so two networks can be compared without logging an address', () => {
    const sources = describeClientIpSources(requestWith(ALL_HEADERS, SOCKET))

    expect(Object.keys(sources).sort()).toEqual(
      ['socket', 'x-forwarded-for', 'x-real-ip', 'x-vercel-forwarded-for'].sort(),
    )
    for (const value of Object.values(sources)) expect(value).toMatch(/^[0-9a-f]{64}$/)
    expect(new Set(Object.values(sources)).size).toBe(4)
    const text = JSON.stringify(sources)
    for (const address of [CLIENT, FORWARDED, VERCEL, SOCKET]) {
      expect(text.includes(address), address).toBe(false)
    }
  })

  it('gives the same hash for the same address from different sources', () => {
    const sources = describeClientIpSources(
      requestWith({ 'x-real-ip': CLIENT, 'x-vercel-forwarded-for': CLIENT }, CLIENT),
    )

    expect(sources['x-real-ip']).toBe(sources['x-vercel-forwarded-for'])
    expect(sources.socket).toBe(sources['x-real-ip'])
  })

  it('reports null for an absent source and "invalid" for a present one that is not an address', () => {
    const sources = describeClientIpSources(
      requestWith({ 'x-real-ip': 'garbage', 'x-forwarded-for': '203.0.113.7:99' }),
    )

    expect(sources).toEqual({
      'x-real-ip': 'invalid',
      'x-forwarded-for': 'invalid',
      'x-vercel-forwarded-for': null,
      socket: null,
    })
  })
})
