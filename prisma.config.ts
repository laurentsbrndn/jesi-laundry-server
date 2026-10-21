import 'dotenv/config'
import { defineConfig } from 'prisma/config'

// Prisma's env() throws when the variable is unset, even for `prisma generate`. postinstall runs
// generate on Vercel and CI, where the direct URL may be absent, so it is read here instead
// (the one allowed process.env exception outside src/config/env.ts, see docs/PLAN.md D6).
const directUrl = process.env.DATABASE_URL_UNPOOLED

export default defineConfig({
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(directUrl !== undefined && directUrl !== '' && { datasource: { url: directUrl } }),
})
