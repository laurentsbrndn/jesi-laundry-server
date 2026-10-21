import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { created, ok, paginated } from './response.js'

function buildApp() {
  const app = express()
  app.get('/ok', (_req, res) => {
    ok(res, { id: 1 })
  })
  app.get('/ok-meta', (_req, res) => {
    ok(res, { id: 1 }, { source: 'test' })
  })
  app.post('/created', (_req, res) => {
    created(res, { id: 'abc' })
  })
  app.get('/page', (req, res) => {
    paginated(res, ['a', 'b'], { page: 2, pageSize: 2, total: Number(req.query.total) })
  })
  return app
}

describe('response helpers', () => {
  const app = buildApp()

  it('ok wraps data and adds meta only when given', async () => {
    expect((await request(app).get('/ok')).body).toEqual({ data: { id: 1 } })
    expect((await request(app).get('/ok-meta')).body).toEqual({
      data: { id: 1 },
      meta: { source: 'test' },
    })
  })

  it('created responds 201', async () => {
    const res = await request(app).post('/created')

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ data: { id: 'abc' } })
  })

  it.each([
    [5, 3],
    [4, 2],
    [0, 0],
  ])('paginated with total %i reports %i pages', async (total, totalPages) => {
    const res = await request(app).get(`/page?total=${total}`)

    expect(res.body).toEqual({
      data: ['a', 'b'],
      meta: { page: 2, pageSize: 2, total, totalPages },
    })
  })
})
