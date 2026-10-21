import { pino } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import {
  TURNSTILE_VERIFY_URL,
  createDisabledTurnstileVerifier,
  createTurnstileVerifier,
} from './turnstile.js'

const logger = pino({ level: 'silent' })

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status })
}

function build(fetchImpl: typeof fetch, timeoutMs?: number) {
  return createTurnstileVerifier({
    secret: 'secret-key',
    logger,
    fetch: fetchImpl,
    ...(timeoutMs !== undefined && { timeoutMs }),
  })
}

describe('turnstile verifier', () => {
  it('posts secret, response, and remoteip as a form to siteverify', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true }))

    await build(fetchMock).verify({ token: 'tok', ip: '203.0.113.7' })

    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(TURNSTILE_VERIFY_URL)
    expect(init.method).toBe('POST')
    const body = init.body as URLSearchParams
    expect(Object.fromEntries(body)).toEqual({
      secret: 'secret-key',
      response: 'tok',
      remoteip: '203.0.113.7',
    })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('accepts a token Cloudflare confirms', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true }))

    await expect(
      build(fetchMock as unknown as typeof fetch).verify({ token: 'tok', ip: '1.1.1.1' }),
    ).resolves.toBe(true)
  })

  it('rejects a token Cloudflare refuses (for example a replayed one)', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ success: false, 'error-codes': ['timeout-or-duplicate'] }))

    await expect(
      build(fetchMock as unknown as typeof fetch).verify({ token: 'tok', ip: '1.1.1.1' }),
    ).resolves.toBe(false)
  })

  it('rejects an empty token without calling Cloudflare', async () => {
    const fetchMock = vi.fn()

    await expect(
      build(fetchMock as unknown as typeof fetch).verify({ token: '', ip: '1.1.1.1' }),
    ).resolves.toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['a non-200 status', () => Promise.resolve(jsonResponse({ success: true }, 500))],
    ['a network error', () => Promise.reject(new TypeError('fetch failed'))],
    ['malformed JSON', () => Promise.resolve(new Response('<html>oops</html>', { status: 200 }))],
    ['a body without success', () => Promise.resolve(jsonResponse({}))],
    ['success as a string', () => Promise.resolve(jsonResponse({ success: 'true' }))],
  ])('fails closed on %s', async (_case, respond) => {
    const fetchMock = vi.fn().mockImplementation(respond)

    await expect(
      build(fetchMock as unknown as typeof fetch).verify({ token: 'tok', ip: '1.1.1.1' }),
    ).resolves.toBe(false)
  })

  it('fails closed when Cloudflare is too slow', async () => {
    const slow = (_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          reject(new DOMException('aborted', 'TimeoutError'))
        })
      })

    await expect(
      build(slow as unknown as typeof fetch, 20).verify({ token: 'tok', ip: '1.1.1.1' }),
    ).resolves.toBe(false)
  })
})

describe('disabled turnstile verifier', () => {
  it('always passes, even without a token', async () => {
    await expect(
      createDisabledTurnstileVerifier().verify({ token: '', ip: '1.1.1.1' }),
    ).resolves.toBe(true)
  })
})
