import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { errorHandler } from './error-handler.js'
import { createOriginCheck } from './origin-check.js'
import { requestId } from './request-id.js'

const ALLOWED = ['http://localhost:5173', 'https://jesi.vercel.app']

function buildApp() {
  const app = express()
  app.use(requestId)
  app.use(createOriginCheck(ALLOWED))
  app.all('/thing', (_req, res) => {
    res.json({ data: 'done' })
  })
  app.use(errorHandler)
  return app
}

describe('origin check (CSRF)', () => {
  const app = buildApp()

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)(
    'lets %s through with an allowed Origin',
    async (method) => {
      const res = await request(app)
        [method.toLowerCase() as 'post']('/thing')
        .set('Origin', ALLOWED[1] ?? '')

      expect(res.status).toBe(200)
    },
  )

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)(
    'rejects %s without an Origin',
    async (method) => {
      const res = await request(app)[method.toLowerCase() as 'post']('/thing')

      expect(res.status).toBe(403)
      expect(res.headers['cache-control']).toBe('no-store')
      expect(res.body).toMatchObject({
        error: { code: 'FORBIDDEN', message: 'Origin not allowed' },
      })
    },
  )

  it.each([
    ['another site', 'https://evil.example'],
    ['the literal "null" (sandboxed iframes, redirects)', 'null'],
    ['a different scheme', 'http://jesi.vercel.app'],
    ['a different port', 'http://localhost:3000'],
    ['an allowed origin with a trailing slash', 'http://localhost:5173/'],
    ['a look-alike prefix', 'https://jesi.vercel.app.evil.example'],
    ['an empty value', ''],
  ])('rejects %s', async (_case, origin) => {
    const res = await request(app).post('/thing').set('Origin', origin)

    expect(res.status).toBe(403)
  })

  it.each(['GET', 'HEAD', 'OPTIONS'] as const)(
    'does not check safe %s requests',
    async (method) => {
      const res = await request(app)[method.toLowerCase() as 'get']('/thing')

      expect(res.status).toBe(200)
    },
  )
})
