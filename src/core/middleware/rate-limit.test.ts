import express from 'express'
import { pino } from 'pino'
import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import type { RateLimiter } from '../rate-limit/rate-limiter.js'
import { errorHandler } from './error-handler.js'
import { rateLimit } from './rate-limit.js'
import { requestId } from './request-id.js'

const logger = pino({ level: 'silent' })

function buildApp(limiter: RateLimiter, now = () => 1_000_000, failOpen?: boolean) {
  const app = express()
  app.use(requestId)
  app.use(
    rateLimit({
      limiter,
      key: (req) => req.ip ?? 'unknown',
      logger,
      now,
      ...(failOpen !== undefined && { failOpen }),
    }),
  )
  app.get('/ping', (_req, res) => {
    res.json({ data: 'pong' })
  })
  app.use(errorHandler)
  return app
}

describe('rateLimit middleware', () => {
  it('passes requests the limiter allows', async () => {
    const limiter: RateLimiter = {
      limit: () => Promise.resolve({ allowed: true, remaining: 5, resetAt: 0 }),
    }

    const res = await request(buildApp(limiter)).get('/ping')

    expect(res.status).toBe(200)
    expect(res.headers['retry-after']).toBeUndefined()
  })

  it('answers 429 with the error envelope and Retry-After in seconds', async () => {
    const limiter: RateLimiter = {
      limit: () => Promise.resolve({ allowed: false, remaining: 0, resetAt: 1_000_000 + 12_300 }),
    }

    const res = await request(buildApp(limiter)).get('/ping')

    expect(res.status).toBe(429)
    expect(res.headers['retry-after']).toBe('13')
    expect(res.headers['cache-control']).toBe('no-store')
    expect(res.body).toEqual({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests, please try again later',
        requestId: res.headers['x-request-id'],
      },
    })
  })

  it('never reports a Retry-After below 1 second', async () => {
    const limiter: RateLimiter = {
      limit: () => Promise.resolve({ allowed: false, remaining: 0, resetAt: 0 }),
    }

    expect((await request(buildApp(limiter)).get('/ping')).headers['retry-after']).toBe('1')
  })

  it('passes the derived key to the limiter', async () => {
    const limit = vi.fn().mockResolvedValue({ allowed: true, remaining: 1, resetAt: 0 })

    await request(buildApp({ limit })).get('/ping')

    expect(limit).toHaveBeenCalledWith(expect.any(String))
  })

  it('fails open when the store is unavailable', async () => {
    const limiter: RateLimiter = { limit: () => Promise.reject(new Error('redis down')) }

    const res = await request(buildApp(limiter)).get('/ping')

    expect(res.status).toBe(200)
  })

  it('rejects with 429 when the store is down and failOpen is false', async () => {
    const limiter: RateLimiter = { limit: () => Promise.reject(new Error('redis down')) }

    const res = await request(buildApp(limiter, () => 1_000_000, false)).get('/ping')

    expect(res.status).toBe(429)
    expect(res.headers['retry-after']).toBe('60')
  })
})
