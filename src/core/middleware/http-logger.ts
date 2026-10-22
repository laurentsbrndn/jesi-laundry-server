import type { Logger } from 'pino'
import { pinoHttp } from 'pino-http'
import { logger } from '../logger.js'

interface SerializedRequest {
  id?: unknown
  method?: string
  url?: string
}

/**
 * What a request log line keeps: the request id, the method, and the path WITHOUT its query string.
 * Headers (visitor IP, geolocation, user agent) and the query (admin searches contain phone numbers
 * and names) are personal data and stay out of the logs. The status code and timing stay.
 */
export function serializeRequest(req: SerializedRequest) {
  return { id: req.id, method: req.method, path: (req.url ?? '').split('?')[0] }
}

export function createHttpLogger(baseLogger: Logger) {
  return pinoHttp({
    logger: baseLogger,
    quietReqLogger: true,
    customAttributeKeys: { reqId: 'requestId' },
    serializers: {
      req: serializeRequest,
      res: (res: { statusCode?: number }) => ({ statusCode: res.statusCode }),
    },
    customLogLevel: (_req, res, error) => {
      if (error !== undefined || res.statusCode >= 500) return 'error'
      if (res.statusCode >= 400) return 'warn'
      return 'info'
    },
  })
}

export const httpLogger = createHttpLogger(logger)
