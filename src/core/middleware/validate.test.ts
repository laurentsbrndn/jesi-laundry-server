import express, { json } from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { errorHandler } from './error-handler.js'
import { httpLogger } from './http-logger.js'
import { requestId } from './request-id.js'
import { validate } from './validate.js'

const updateItem = validate({
  params: z.object({ id: z.uuid() }),
  query: z.object({ page: z.coerce.number().int().min(1).default(1) }),
  body: z.object({ name: z.string().min(1) }),
})

function buildApp() {
  const app = express()
  app.use(requestId)
  app.use(httpLogger)
  app.use(json())
  app.post('/items/:id', updateItem, (_req, res) => {
    res.json(updateItem.get(res))
  })
  app.use(errorHandler)
  return app
}

const ID = '0192f3a4-5b6c-7d8e-9f01-23456789abcd'

describe('validate', () => {
  const app = buildApp()

  it('exposes parsed and coerced input and strips unknown keys', async () => {
    const res = await request(app)
      .post(`/items/${ID}?page=2&extra=1`)
      .send({ name: 'Cuci Kering', role: 'OWNER' })

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      params: { id: ID },
      query: { page: 2 },
      body: { name: 'Cuci Kering' },
    })
  })

  it('applies schema defaults', async () => {
    const res = await request(app).post(`/items/${ID}`).send({ name: 'Setrika' })

    expect((res.body as { query: unknown }).query).toEqual({ page: 1 })
  })

  it('reports every invalid field with its request part', async () => {
    const res = await request(app).post('/items/not-a-uuid?page=0').send({ name: '' })

    expect(res.status).toBe(400)
    const { error } = res.body as { error: { code: string; details: { path: string }[] } }
    expect(error.code).toBe('VALIDATION_ERROR')
    expect(error.details.map((detail) => detail.path)).toEqual([
      'params.id',
      'query.page',
      'body.name',
    ])
  })

  it('rejects a missing body', async () => {
    const res = await request(app).post(`/items/${ID}`)

    expect(res.status).toBe(400)
    const { error } = res.body as { error: { details: { path: string }[] } }
    expect(error.details.map((detail) => detail.path)).toEqual(['body'])
  })
})
