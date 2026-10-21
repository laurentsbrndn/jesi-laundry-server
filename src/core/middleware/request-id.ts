import { randomUUID } from 'node:crypto'
import type { RequestHandler } from 'express'

export const REQUEST_ID_HEADER = 'X-Request-Id'
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,128}$/

/** Reuses a well-formed incoming X-Request-Id or generates one, and echoes it on the response. */
export const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.get(REQUEST_ID_HEADER)
  const id = incoming !== undefined && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID()
  // pino-http keeps an existing req.id, so every log line carries the same id.
  req.id = id
  res.locals.requestId = id
  res.setHeader(REQUEST_ID_HEADER, id)
  next()
}
