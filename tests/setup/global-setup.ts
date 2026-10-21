import { execFileSync } from 'node:child_process'
import { loadEnv } from 'vite'
import { databaseIdentity } from '../helpers/database-identity.js'

/**
 * Applies migrations to the Neon `test` branch before the test run. Does nothing when
 * TEST_DATABASE_URL is empty (integration tests are then skipped). Refuses to run when the URL
 * points at the same database as the dev/main URLs in .env. This file is tooling, outside src/.
 */
export default function setup(): void {
  const fileEnv = loadEnv('test', process.cwd(), '')
  const testUrl = fileEnv.TEST_DATABASE_URL ?? ''
  if (testUrl === '') return

  const others = [fileEnv.DATABASE_URL, fileEnv.DATABASE_URL_UNPOOLED].filter(
    (value): value is string => value !== undefined && value !== '',
  )
  if (others.some((other) => databaseIdentity(other) === databaseIdentity(testUrl))) {
    throw new Error(
      'TEST_DATABASE_URL points at the same database as DATABASE_URL: refusing to run.',
    )
  }

  // dotenv does not override variables that already exist, so the CLI targets the test branch.
  // `env` sets the variable for the child only and leaves the rest of the environment intact.
  execFileSync('env', [`DATABASE_URL_UNPOOLED=${testUrl}`, 'npx', 'prisma', 'migrate', 'deploy'], {
    stdio: 'pipe',
  })
}
