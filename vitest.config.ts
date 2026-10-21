import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// Integration tests run against the Neon `test` branch only; unit tests get a dummy URL so that
// importing src/config/env.ts never needs a database. This file is tooling, outside src/.
const testDatabaseUrl = loadEnv('test', process.cwd(), '').TEST_DATABASE_URL ?? ''
const dummyDatabaseUrl = 'postgresql://unit:unit@localhost:5432/unit'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts', 'prisma/**/*.test.ts'],
    globalSetup: ['tests/setup/global-setup.ts'],
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      CORS_ORIGINS: 'http://localhost:5173',
      DATABASE_URL: testDatabaseUrl === '' ? dummyDatabaseUrl : testDatabaseUrl,
      TEST_DATABASE_URL: testDatabaseUrl,
    },
  },
})
