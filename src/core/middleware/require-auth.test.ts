import express from 'express'
import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import type { AdminRoleName, AuthContext } from '../auth/auth-context.js'
import { getAuth } from '../auth/auth-context.js'
import { errorHandler } from './error-handler.js'
import { httpLogger } from './http-logger.js'
import { createRequireAuth, type Authenticate } from './require-auth.js'
import { requireRole } from './require-role.js'
import { requestId } from './request-id.js'

function auth(role: AdminRoleName): AuthContext {
  return {
    user: { id: 'u1', email: 'a@example.id', name: 'A', role },
    sessionId: 's1',
    expiresAt: 1,
  }
}

function buildApp(authenticate: Authenticate) {
  const app = express()
  app.use(requestId)
  app.use(httpLogger)
  app.use(createRequireAuth(authenticate))
  app.get('/any', (_req, res) => {
    res.json({ user: getAuth(res).user.id })
  })
  app.get('/owner', requireRole('OWNER'), (_req, res) => {
    res.json({ data: 'owner area' })
  })
  app.get('/either', requireRole('OWNER', 'EDITOR'), (_req, res) => {
    res.json({ data: 'shared area' })
  })
  app.use(errorHandler)
  return app
}

describe('requireAuth', () => {
  it('answers 401 UNAUTHENTICATED without a session', async () => {
    const res = await request(buildApp(() => Promise.resolve(null))).get('/any')

    expect(res.status).toBe(401)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } })
  })

  it('exposes the authenticated admin to the handlers', async () => {
    const res = await request(buildApp(() => Promise.resolve(auth('EDITOR')))).get('/any')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ user: 'u1' })
  })

  it('passes the request and response to authenticate', async () => {
    const authenticate = vi.fn().mockResolvedValue(auth('OWNER'))

    await request(buildApp(authenticate)).get('/any').set('Cookie', 'jl_session=abc')

    const [req] = authenticate.mock.calls[0] as [{ headers: { cookie?: string } }]
    expect(req.headers.cookie).toBe('jl_session=abc')
  })

  it('lets a rejected authenticate promise reach the error handler as a 500', async () => {
    const res = await request(buildApp(() => Promise.reject(new Error('db down')))).get('/any')

    expect(res.status).toBe(500)
    expect(res.body).toMatchObject({ error: { code: 'INTERNAL_ERROR' } })
  })
})

describe('requireRole', () => {
  it('lets the listed role in', async () => {
    const res = await request(buildApp(() => Promise.resolve(auth('OWNER')))).get('/owner')

    expect(res.status).toBe(200)
  })

  it('answers 403 FORBIDDEN for another role', async () => {
    const res = await request(buildApp(() => Promise.resolve(auth('EDITOR')))).get('/owner')

    expect(res.status).toBe(403)
    expect(res.body).toMatchObject({ error: { code: 'FORBIDDEN' } })
  })

  it('accepts any of several roles', async () => {
    const res = await request(buildApp(() => Promise.resolve(auth('EDITOR')))).get('/either')

    expect(res.status).toBe(200)
  })

  it('answers 401 when used without requireAuth in front of it', async () => {
    const app = express()
    app.use(requestId)
    app.get('/x', requireRole('OWNER'), (_req, res) => {
      res.json({})
    })
    app.use(errorHandler)

    expect((await request(app).get('/x')).status).toBe(401)
  })
})
