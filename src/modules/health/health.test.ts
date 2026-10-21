import express from 'express'
import { pino } from 'pino'
import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHealthController } from './health.controller.js'
import { createHealthPublicRouter } from './health.public.routes.js'
import { createHealthRepository, DB_PING_TIMEOUT_MS } from './health.repository.js'
import { createHealthService } from './health.service.js'

const logger = pino({ level: 'silent' })

describe('healthService.getStatus', () => {
  it('reports ok when the ping succeeds', async () => {
    const service = createHealthService({ ping: () => Promise.resolve(), logger })

    await expect(service.getStatus()).resolves.toEqual({ status: 'ok', db: 'up' })
  })

  it('reports degraded instead of throwing when the ping fails', async () => {
    const service = createHealthService({
      ping: () => Promise.reject(new Error('connection refused')),
      logger,
    })

    await expect(service.getStatus()).resolves.toEqual({ status: 'degraded', db: 'down' })
  })
})

describe('GET /health route', () => {
  function buildApp(ping: () => Promise<void>) {
    const service = createHealthService({ ping, logger })
    const app = express()
    app.use(createHealthPublicRouter(createHealthController(service)))
    return app
  }

  it('responds 200 with the data envelope when the database is up', async () => {
    const res = await request(buildApp(() => Promise.resolve())).get('/health')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ data: { status: 'ok', db: 'up' } })
  })

  it('still responds 200 with degraded when the database is down', async () => {
    const res = await request(buildApp(() => Promise.reject(new Error('down')))).get('/health')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ data: { status: 'degraded', db: 'down' } })
  })
})

describe('healthRepository.ping', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('resolves when SELECT 1 succeeds', async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ '?column?': 1 }])
    const repository = createHealthRepository({ $queryRaw: queryRaw } as never)

    await expect(repository.ping()).resolves.toBeUndefined()
    expect(queryRaw).toHaveBeenCalledOnce()
  })

  it('rejects after the 2 s timeout when the database hangs', async () => {
    vi.useFakeTimers()
    const hanging = vi.fn().mockReturnValue(new Promise(() => undefined))
    const repository = createHealthRepository({ $queryRaw: hanging } as never)

    const result = expect(repository.ping()).rejects.toThrowError(/timed out after 2000 ms/)
    await vi.advanceTimersByTimeAsync(DB_PING_TIMEOUT_MS)
    await result
  })

  it('propagates query errors', async () => {
    const failing = vi.fn().mockRejectedValue(new Error('boom'))
    const repository = createHealthRepository({ $queryRaw: failing } as never)

    await expect(repository.ping()).rejects.toThrowError('boom')
  })
})
