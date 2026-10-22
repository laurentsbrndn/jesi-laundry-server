import express from 'express'
import { pino } from 'pino'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createHttpLogger, serializeRequest } from './http-logger.js'
import { requestId } from './request-id.js'

function capture() {
  const lines: string[] = []
  const logger = pino({ level: 'info' }, { write: (line: string) => lines.push(line) })
  const app = express()
  app.use(requestId)
  app.use(createHttpLogger(logger))
  app.get('/api/v1/admin/inquiries', (_req, res) => {
    res.json({ data: [] })
  })
  app.get('/boom', () => {
    throw new Error('exploded')
  })
  app.use(
    (error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      void error
      res.status(500).json({ error: 'x' })
    },
  )
  return {
    app,
    lines,
    entries: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>),
  }
}

const PERSONAL = {
  query: 'q=0812-3456-7890',
  ip: '203.0.113.7',
  city: 'Jakarta',
  latitude: '-6.2175',
  agent: 'Mozilla/5.0 (Secret Phone)',
}

describe('the request log', () => {
  it('keeps the method, the path, the request id, and the status', async () => {
    const { app, entries } = capture()

    const res = await request(app).get('/api/v1/admin/inquiries?q=0812-3456-7890')

    const entry = entries().at(-1)
    expect(entry).toMatchObject({
      requestId: res.headers['x-request-id'],
      req: { method: 'GET', path: '/api/v1/admin/inquiries' },
      res: { statusCode: 200 },
    })
    expect(typeof entry?.['responseTime']).toBe('number')
  })

  it('leaves out the query string, the IP and geolocation headers, the user agent, and cookies', async () => {
    const { app, lines } = capture()

    await request(app)
      .get(`/api/v1/admin/inquiries?${PERSONAL.query}&page=2`)
      .set('X-Forwarded-For', PERSONAL.ip)
      .set('X-Real-IP', PERSONAL.ip)
      .set('X-Vercel-Forwarded-For', PERSONAL.ip)
      .set('X-Vercel-IP-City', PERSONAL.city)
      .set('X-Vercel-IP-Latitude', PERSONAL.latitude)
      .set('User-Agent', PERSONAL.agent)
      .set('Cookie', 'jl_session=SECRET-SESSION')
      .set('Authorization', 'Bearer SECRET-BEARER')

    const text = lines.join('\n')
    expect(text).toContain('/api/v1/admin/inquiries')
    for (const secret of [
      '0812',
      'page=2',
      '?',
      PERSONAL.ip,
      PERSONAL.city,
      PERSONAL.latitude,
      'Secret Phone',
      'SECRET-SESSION',
      'SECRET-BEARER',
      '127.0.0.1',
      'remoteAddress',
      'headers',
      'x-forwarded-for',
    ]) {
      expect(text.includes(secret), secret).toBe(false)
    }
  })

  it('does not log the response headers either', async () => {
    const { app, lines } = capture()

    await request(app).get('/api/v1/admin/inquiries')

    expect(lines.join('\n')).not.toContain('content-security-policy')
    expect(lines.join('\n')).not.toContain('set-cookie')
  })

  it('logs server errors at the error level with the same minimal request', async () => {
    const { app, entries } = capture()

    await request(app).get('/boom?secret=1')

    const entry = entries().find((candidate) => candidate['level'] === 50)
    expect(entry).toMatchObject({ req: { method: 'GET', path: '/boom' }, res: { statusCode: 500 } })
    expect(JSON.stringify(entry)).not.toContain('secret=1')
  })

  describe('serializeRequest', () => {
    it.each([
      ['/a/b?x=1', '/a/b'],
      ['/a/b', '/a/b'],
      ['/a/b?', '/a/b'],
      ['/?x=1&y=2', '/'],
      ['', ''],
    ])('turns %j into the path %j', (url, path) => {
      expect(serializeRequest({ id: 'r1', method: 'GET', url })).toEqual({
        id: 'r1',
        method: 'GET',
        path,
      })
    })
  })
})
