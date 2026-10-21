import { pinoHttp } from 'pino-http'
import { logger } from '../logger.js'

export const httpLogger = pinoHttp({
  logger,
  quietReqLogger: true,
  customAttributeKeys: { reqId: 'requestId' },
  customLogLevel: (_req, res, error) => {
    if (error !== undefined || res.statusCode >= 500) return 'error'
    if (res.statusCode >= 400) return 'warn'
    return 'info'
  },
})
