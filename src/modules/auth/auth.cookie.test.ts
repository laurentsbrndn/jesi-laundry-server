import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { clearSessionCookie, setSessionCookie, type SessionCookieSettings } from './auth.cookie.js'

const NOW = new Date('2026-10-21T03:00:00.000Z')
const DAY = 24 * 60 * 60 * 1000

function cookieHeader(
  settings: SessionCookieSettings,
  action: 'set' | 'clear',
  expiresAt = new Date(NOW.getTime() + 7 * DAY),
) {
  const app = express()
  app.get('/x', (_req, res) => {
    if (action === 'set') setSessionCookie(res, settings, 'tok_123', expiresAt, NOW)
    else clearSessionCookie(res, settings)
    res.end()
  })
  return request(app)
    .get('/x')
    .then((res) => [res.headers['set-cookie'] ?? []].flat().join('; '))
}

const lax: SessionCookieSettings = { name: 'jl_session', sameSite: 'lax', secure: false }

describe('session cookie', () => {
  it('is HttpOnly, scoped to /api/v1/admin, and SameSite=Lax', async () => {
    const header = await cookieHeader(lax, 'set')

    expect(header).toContain('jl_session=tok_123')
    expect(header).toContain('HttpOnly')
    expect(header).toContain('Path=/api/v1/admin')
    expect(header).toContain('SameSite=Lax')
    expect(header).not.toContain('Secure')
    expect(header).not.toContain('Domain=')
  })

  it('lives exactly as long as the server-side session', async () => {
    const header = await cookieHeader(lax, 'set', new Date(NOW.getTime() + 7 * DAY))

    expect(header).toContain(`Max-Age=${7 * 24 * 60 * 60}`)
  })

  it('never uses a negative lifetime', async () => {
    const header = await cookieHeader(lax, 'set', new Date(NOW.getTime() - DAY))

    expect(header).toContain('Max-Age=0')
  })

  it('adds Secure when required and honors SameSite=None and Domain', async () => {
    const header = await cookieHeader(
      { name: 'admin', sameSite: 'none', secure: true, domain: '.example.id' },
      'set',
    )

    expect(header).toContain('admin=tok_123')
    expect(header).toContain('Secure')
    expect(header).toContain('SameSite=None')
    expect(header).toContain('Domain=.example.id')
  })

  it('clears with the same name, path, and flags so the browser actually removes it', async () => {
    const header = await cookieHeader(
      { name: 'admin', sameSite: 'none', secure: true, domain: '.example.id' },
      'clear',
    )

    expect(header).toContain('admin=;')
    expect(header).toContain('Path=/api/v1/admin')
    expect(header).toContain('Domain=.example.id')
    expect(header).toContain('Secure')
    expect(header).toContain('SameSite=None')
    expect(header).toContain('HttpOnly')
    expect(header).toMatch(/Expires=Thu, 01 Jan 1970/)
  })
})
