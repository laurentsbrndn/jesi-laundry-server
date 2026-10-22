import { createInterface } from 'node:readline'
import { runSeed, type SeedCliIo } from '../src/cli/seed.js'
import { describeDatabase } from '../src/cli/admin-reset-password.js'
import { env } from '../src/config/env.js'
import { prisma } from '../src/core/db/prisma.js'
import { logger } from '../src/core/logger.js'
import { hashPassword } from '../src/core/security/password.js'
import { seedDatabase, seedOwner, type SeedAdmin } from './seed-database.js'

async function resolveAdmin(): Promise<SeedAdmin | undefined> {
  // env.ts guarantees both are set or neither, and that the password has 12+ characters.
  if (env.SEED_ADMIN_EMAIL === undefined || env.SEED_ADMIN_PASSWORD === undefined) return undefined
  return {
    email: env.SEED_ADMIN_EMAIL,
    passwordHash: await hashPassword(env.SEED_ADMIN_PASSWORD),
  }
}

const io: SeedCliIo = {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
  // Closed or empty standard input counts as an empty answer, so the command aborts cleanly.
  ask: (question) =>
    new Promise((resolve) => {
      const readline = createInterface({ input: process.stdin, output: process.stdout })
      readline.once('close', () => {
        resolve('')
      })
      readline.question(question, (answer) => {
        resolve(answer)
        readline.close()
      })
    }),
}

try {
  const admin = await resolveAdmin()
  process.exitCode = await runSeed(process.argv.slice(2), io, {
    nodeEnv: env.NODE_ENV,
    databaseTarget: describeDatabase(env.DATABASE_URL),
    hasOwnerCredentials: admin !== undefined,
    seedOwner: () => (admin === undefined ? Promise.resolve({}) : seedOwner(prisma, admin, logger)),
    seedSample: () => seedDatabase(prisma, admin, logger),
  })
} catch (error) {
  logger.error({ err: error }, 'Seed failed')
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
