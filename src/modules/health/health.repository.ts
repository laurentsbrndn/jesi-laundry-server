import type { PrismaClient } from '../../generated/prisma/client.js'

export const DB_PING_TIMEOUT_MS = 2000

type PingClient = Pick<PrismaClient, '$queryRaw'>

/** The only raw SQL in the codebase (spec §9.1): a `SELECT 1` ping that gives up after 2 s. */
export function createHealthRepository(client: PingClient) {
  return {
    async ping(): Promise<void> {
      let timer: NodeJS.Timeout | undefined
      const timeout = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Database ping timed out after ${DB_PING_TIMEOUT_MS} ms`))
        }, DB_PING_TIMEOUT_MS)
      })
      try {
        await Promise.race([client.$queryRaw`SELECT 1`, timeout])
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

export type HealthRepository = ReturnType<typeof createHealthRepository>
