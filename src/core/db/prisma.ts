import { PrismaNeon } from '@prisma/adapter-neon'
import { env } from '../../config/env.js'
import { PrismaClient } from '../../generated/prisma/client.js'

// Neon computes scale to zero. The driver has no connection timeout by default, and the URL's
// connect_timeout is not guaranteed to reach it, so the timeout is set explicitly.
const adapter = new PrismaNeon({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 15_000,
})

// Module-level singleton: reused across invocations on Fluid compute.
export const prisma = new PrismaClient({
  adapter,
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
})
