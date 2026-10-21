import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { NO_STORE, PUBLIC_CACHE_CONTROL, noStore, publicCache } from './cache.js'

function buildApp() {
  const app = express()
  app.use(noStore)
  app.use('/public', publicCache)
  app.all('/{*path}', (_req, res) => {
    res.json({ data: null })
  })
  return app
}

describe('cache headers', () => {
  const app = buildApp()

  it('defaults to no-store', async () => {
    expect((await request(app).get('/admin')).headers['cache-control']).toBe(NO_STORE)
  })

  it('marks public GET responses as CDN-cacheable', async () => {
    expect((await request(app).get('/public/faqs')).headers['cache-control']).toBe(
      PUBLIC_CACHE_CONTROL,
    )
  })

  it('keeps no-store for public non-GET requests', async () => {
    expect((await request(app).post('/public/inquiries')).headers['cache-control']).toBe(NO_STORE)
  })
})
