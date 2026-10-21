import type { DbStatus, HealthDto } from './health.schema.js'

interface HealthServiceDeps {
  checkDb: () => Promise<DbStatus>
}

export function createHealthService({ checkDb }: HealthServiceDeps) {
  return {
    async getStatus(): Promise<HealthDto> {
      const db = await checkDb()
      return { status: db === 'down' ? 'degraded' : 'ok', db }
    },
  }
}

export type HealthService = ReturnType<typeof createHealthService>
