import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// Integration tests run against the Neon `test` branch only; unit tests get a dummy URL so that
// importing src/config/env.ts never needs a database. This file is tooling, outside src/.
const testDatabaseUrl = loadEnv('test', process.cwd(), '').TEST_DATABASE_URL ?? ''
const dummyDatabaseUrl = 'postgresql://unit:unit@localhost:5432/unit'

export default defineConfig({
  test: {
    environment: 'node',
    // Integration tests make many round trips to a remote Neon branch.
    testTimeout: 60_000,
    hookTimeout: 60_000,
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts', 'prisma/**/*.test.ts'],
    fileParallelism: false,
    globalSetup: ['tests/setup/global-setup.ts'],
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      CORS_ORIGINS: 'http://localhost:5173',
      // No Cloudflare or Resend calls from tests.
      TURNSTILE_ENABLED: 'false',
      RESEND_API_KEY: '',
      MAIL_FROM: '',
      INQUIRY_NOTIFY_TO: '',
      IP_HASH_SALT: 'unit-test-salt-unit-test-salt-unit-test-salt',
      DATABASE_URL: testDatabaseUrl === '' ? dummyDatabaseUrl : testDatabaseUrl,
      TEST_DATABASE_URL: testDatabaseUrl,
    },
  },
})
