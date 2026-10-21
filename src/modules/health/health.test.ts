import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../../core/http/create-app.js'
import { createHealthService } from './health.service.js'

describe('GET /api/v1/health', () => {
  it('reports ok with the database check skipped, never cached', async () => {
    const res = await request(createApp()).get('/api/v1/health')

    expect(res.status).toBe(200)
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body).toEqual({ data: { status: 'ok', db: 'skipped' } })
  })
})

describe('healthService.getStatus', () => {
  it.each([
    ['up', 'ok'],
    ['skipped', 'ok'],
    ['down', 'degraded'],
  ] as const)('maps db %s to status %s', async (db, status) => {
    const service = createHealthService({ checkDb: () => Promise.resolve(db) })

    await expect(service.getStatus()).resolves.toEqual({ status, db })
  })
})
