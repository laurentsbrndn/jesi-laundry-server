import { env } from '../src/config/env.js'
import { prisma } from '../src/core/db/prisma.js'
import { logger } from '../src/core/logger.js'
import { hashPassword } from '../src/core/security/password.js'
import { seedDatabase, type SeedAdmin } from './seed-database.js'

async function resolveAdmin(): Promise<SeedAdmin | undefined> {
  // env.ts guarantees both are set or neither, and that the password has 12+ characters.
  if (env.SEED_ADMIN_EMAIL === undefined || env.SEED_ADMIN_PASSWORD === undefined) return undefined
  return {
    email: env.SEED_ADMIN_EMAIL,
    passwordHash: await hashPassword(env.SEED_ADMIN_PASSWORD),
  }
}

try {
  await seedDatabase(prisma, await resolveAdmin(), logger)
} catch (error) {
  logger.error({ err: error }, 'Seed failed')
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
