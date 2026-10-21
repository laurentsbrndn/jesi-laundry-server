import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { createApp } from './create-app.js'

// The health route pings the database; these tests are about HTTP behaviour only.
vi.mock('../db/prisma.js', () => ({ prisma: { $queryRaw: vi.fn().mockResolvedValue([]) } }))

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('createApp', () => {
  const app = createApp()

  it('returns the error envelope for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist')

    expect(res.status).toBe(404)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
        requestId: res.headers['x-request-id'],
      },
    })
  })

  it('echoes a well-formed incoming X-Request-Id', async () => {
    const res = await request(app).get('/api/v1/health').set('X-Request-Id', 'req_12345.abc-DEF')

    expect(res.headers['x-request-id']).toBe('req_12345.abc-DEF')
  })

  it.each([
    ['too short', 'abc'],
    ['invalid characters', 'bad id <script>'],
    ['too long', 'a'.repeat(129)],
  ])('replaces an X-Request-Id that is %s with a generated UUID', async (_case, value) => {
    const res = await request(app).get('/api/v1/health').set('X-Request-Id', value)

    expect(res.headers['x-request-id']).toMatch(UUID)
  })

  it('sets security headers and hides the framework', async () => {
    const res = await request(app).get('/api/v1/health')

    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-powered-by']).toBeUndefined()
  })

  it('allows only allowlisted CORS origins', async () => {
    const allowed = await request(app).get('/api/v1/health').set('Origin', 'http://localhost:5173')
    const denied = await request(app).get('/api/v1/health').set('Origin', 'https://evil.example')

    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(allowed.headers['access-control-allow-credentials']).toBeUndefined()
    expect(allowed.headers.vary).toContain('Origin')
    expect(denied.headers['access-control-allow-origin']).toBeUndefined()
  })
})
