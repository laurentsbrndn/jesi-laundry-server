import express, { json } from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { AppError, NotFoundError } from '../errors/app-error.js'
import { errorHandler } from './error-handler.js'
import { httpLogger } from './http-logger.js'
import { requestId } from './request-id.js'

function buildApp() {
  const app = express()
  app.use(requestId)
  app.use(httpLogger)
  app.use(json({ limit: '100kb' }))
  app.get('/conflict', () => {
    throw new AppError('CONFLICT', 'Slug already exists', [{ field: 'slug' }])
  })
  app.get('/missing', () => {
    throw new NotFoundError()
  })
  app.get('/prisma-unique', () => {
    throw Object.assign(new Error('Unique constraint failed'), {
      name: 'PrismaClientKnownRequestError',
      code: 'P2002',
    })
  })
  app.get('/boom', () => {
    throw new Error('connection string leaked')
  })
  app.get('/async-boom', async () => {
    await Promise.resolve()
    throw new Error('async failure')
  })
  app.post('/echo', (req, res) => {
    res.json({ data: req.body as unknown })
  })
  app.use(errorHandler)
  return app
}

describe('errorHandler', () => {
  const app = buildApp()

  it('renders an AppError with its code, status, details, and the request id', async () => {
    const res = await request(app).get('/conflict')

    expect(res.status).toBe(409)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: 'Slug already exists',
        details: [{ field: 'slug' }],
        requestId: res.headers['x-request-id'],
      },
    })
  })

  it('omits details when there are none', async () => {
    const res = await request(app).get('/missing')

    expect(res.status).toBe(404)
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Resource not found',
        requestId: res.headers['x-request-id'],
      },
    })
  })

  it('maps Prisma unique violations to CONFLICT without leaking the original message', async () => {
    const res = await request(app).get('/prisma-unique')

    expect(res.status).toBe(409)
    expect((res.body as { error: { code: string } }).error.code).toBe('CONFLICT')
    expect(res.text).not.toContain('Unique constraint failed')
  })

  it('hides unknown errors behind INTERNAL_ERROR without a stack or the original message', async () => {
    const res = await request(app).get('/boom')

    expect(res.status).toBe(500)
    expect(res.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
        requestId: res.headers['x-request-id'],
      },
    })
    expect(res.text).not.toContain('leaked')
    expect(res.text).not.toContain('stack')
  })

  it('catches rejected async handlers', async () => {
    const res = await request(app).get('/async-boom')

    expect(res.status).toBe(500)
    expect((res.body as { error: { code: string } }).error.code).toBe('INTERNAL_ERROR')
  })

  it('maps malformed JSON to VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/echo')
      .set('Content-Type', 'application/json')
      .send('{"name":')

    expect(res.status).toBe(400)
    expect((res.body as { error: { code: string; message: string } }).error).toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Malformed request body',
    })
  })

  it('maps bodies over 100kb to PAYLOAD_TOO_LARGE', async () => {
    const res = await request(app)
      .post('/echo')
      .send({ text: 'x'.repeat(101 * 1024) })

    expect(res.status).toBe(413)
    expect((res.body as { error: { code: string } }).error.code).toBe('PAYLOAD_TOO_LARGE')
  })
})
