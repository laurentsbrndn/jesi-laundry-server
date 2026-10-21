import { describe, expect, it } from 'vitest'
import { getClientIp } from './client-ip.js'

function requestWith(headers: Record<string, string>, remoteAddress?: string) {
  return {
    get: (name: string) => headers[name.toLowerCase()],
    socket: { remoteAddress },
  } as Parameters<typeof getClientIp>[0]
}

describe('getClientIp', () => {
  it('prefers x-real-ip', () => {
    expect(
      getClientIp(requestWith({ 'x-real-ip': '203.0.113.7', 'x-forwarded-for': '1.1.1.1' })),
    ).toBe('203.0.113.7')
  })

  it('falls back to the first x-forwarded-for entry', () => {
    expect(getClientIp(requestWith({ 'x-forwarded-for': '198.51.100.2, 10.0.0.1' }))).toBe(
      '198.51.100.2',
    )
  })

  it('falls back to the socket address, then to "unknown"', () => {
    expect(getClientIp(requestWith({}, '::1'))).toBe('::1')
    expect(getClientIp(requestWith({}))).toBe('unknown')
  })

  it('ignores blank headers', () => {
    expect(
      getClientIp(requestWith({ 'x-real-ip': '  ', 'x-forwarded-for': ' ' }, '127.0.0.1')),
    ).toBe('127.0.0.1')
  })
})
