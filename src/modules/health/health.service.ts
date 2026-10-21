import type { Logger } from 'pino'
import type { HealthDto } from './health.schema.js'

interface HealthServiceDeps {
  ping: () => Promise<void>
  logger: Logger
}

export function createHealthService({ ping, logger }: HealthServiceDeps) {
  return {
    /** Never throws: a failing database is reported as `degraded`, not as a server error. */
    async getStatus(): Promise<HealthDto> {
      try {
        await ping()
        return { status: 'ok', db: 'up' }
      } catch (error) {
        logger.warn({ err: error }, 'Database health check failed')
        return { status: 'degraded', db: 'down' }
      }
    },
  }
}

export type HealthService = ReturnType<typeof createHealthService>
