import type { RateLimiter } from '../rate-limit/rate-limiter.js'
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

  it('mounts the cron route closed: 401 without the secret, never cached', async () => {
    const res = await request(app).get('/api/v1/internal/cron/cleanup')

    expect(res.status).toBe(401)
    expect(res.headers['cache-control']).toBe('no-store')
    expect((res.body as { error: { code: string } }).error.code).toBe('UNAUTHENTICATED')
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

  describe('public API middleware order', () => {
    function appWith(allowed: boolean) {
      const limit = vi.fn().mockResolvedValue({ allowed, remaining: 0, resetAt: Date.now() + 5000 })
      const limiter: RateLimiter = { limit }
      return { limit, app: createApp({ publicLimiter: limiter }) }
    }

    it('does not rate limit /health', async () => {
      const { app, limit } = appWith(false)

      const res = await request(app).get('/api/v1/health')

      expect(res.status).toBe(200)
      expect(limit).not.toHaveBeenCalled()
    })

    it('rate limits public routes with a hashed, namespaced key', async () => {
      const { app, limit } = appWith(true)

      await request(app).get('/api/v1/does-not-exist').set('X-Real-IP', '203.0.113.7')

      expect(limit).toHaveBeenCalledOnce()
      const key = limit.mock.calls[0]?.[0] as string
      expect(key).toMatch(/^public:[0-9a-f]{64}$/)
      expect(key).not.toContain('203.0.113.7')
    })

    it('answers 429 with Retry-After before touching any handler', async () => {
      const { app } = appWith(false)

      const res = await request(app).get('/api/v1/site')

      expect(res.status).toBe(429)
      expect(res.headers['retry-after']).toMatch(/^[1-9]\d*$/)
      expect(res.headers['cache-control']).toBe('no-store')
      expect((res.body as { error: { code: string } }).error.code).toBe('RATE_LIMITED')
    })

    it('keeps error responses no-store even on public routes', async () => {
      const { app } = appWith(true)

      const res = await request(app).get('/api/v1/services/Bad%20Slug')

      expect(res.status).toBe(400)
      expect(res.headers['cache-control']).toBe('no-store')
    })
  })

  describe('admin routes', () => {
    const origin = 'http://localhost:5173'

    it('answers an admin preflight with credentials allowed for the allowlisted origin', async () => {
      const res = await request(createApp())
        .options('/api/v1/admin/auth/login')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type')

      expect(res.status).toBe(204)
      expect(res.headers['access-control-allow-origin']).toBe(origin)
      expect(res.headers['access-control-allow-credentials']).toBe('true')
    })

    it('never allows credentials on public routes', async () => {
      const res = await request(createApp()).get('/api/v1/health').set('Origin', origin)

      expect(res.headers['access-control-allow-origin']).toBe(origin)
      expect(res.headers['access-control-allow-credentials']).toBeUndefined()
    })

    it('does not treat look-alike paths as admin', async () => {
      const res = await request(createApp()).get('/api/v1/administrators').set('Origin', origin)

      expect(res.headers['access-control-allow-credentials']).toBeUndefined()
    })

    it('does not give credentials to a foreign origin on admin routes', async () => {
      const res = await request(createApp())
        .options('/api/v1/admin/auth/login')
        .set('Origin', 'https://evil.example')
        .set('Access-Control-Request-Method', 'POST')

      expect(res.headers['access-control-allow-origin']).toBeUndefined()
    })

    it('rejects a state-changing admin request without an allowed Origin before any handler runs', async () => {
      const res = await request(createApp()).post('/api/v1/admin/auth/login').send({})

      expect(res.status).toBe(403)
      expect(res.headers['cache-control']).toBe('no-store')
      expect((res.body as { error: { code: string } }).error.code).toBe('FORBIDDEN')
    })

    it('answers 401 for protected admin routes without a session and never caches them', async () => {
      const res = await request(createApp()).get('/api/v1/admin/auth/me')

      expect(res.status).toBe(401)
      expect(res.headers['cache-control']).toBe('no-store')
    })

    it('answers 401 (not a cacheable 404) for unknown admin paths without a session', async () => {
      const res = await request(createApp()).get('/api/v1/admin/does-not-exist')

      expect(res.status).toBe(401)
      expect(res.headers['cache-control']).toBe('no-store')
    })
  })
})
