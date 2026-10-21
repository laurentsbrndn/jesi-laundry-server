import { PrismaNeon } from '@prisma/adapter-neon'
import { env } from '../../src/config/env.js'
import { PrismaClient } from '../../src/generated/prisma/client.js'

export const hasTestDatabase = env.TEST_DATABASE_URL !== undefined

/** Client for the Neon `test` branch. Throws unless DATABASE_URL is the test URL. */
export function createTestPrisma(): PrismaClient {
  if (env.TEST_DATABASE_URL === undefined || env.DATABASE_URL !== env.TEST_DATABASE_URL) {
    throw new Error('Integration tests need TEST_DATABASE_URL (the test branch).')
  }
  const adapter = new PrismaNeon({
    connectionString: env.TEST_DATABASE_URL,
    connectionTimeoutMillis: 15_000,
  })
  return new PrismaClient({ adapter, log: ['error'] })
}

/** Deletes all rows in FK-safe order (children first). Never TRUNCATE (spec §9.1). */
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.adminSession.deleteMany(),
    prisma.inquiry.deleteMany(),
    prisma.testimonial.deleteMany(),
    prisma.servicePrice.deleteMany(),
    prisma.service.deleteMany(),
    prisma.serviceCategory.deleteMany(),
    prisma.galleryItem.deleteMany(),
    prisma.promotion.deleteMany(),
    prisma.article.deleteMany(),
    prisma.faq.deleteMany(),
    prisma.operatingHour.deleteMany(),
    prisma.serviceArea.deleteMany(),
    prisma.businessProfile.deleteMany(),
    prisma.outlet.deleteMany(),
    prisma.mediaAsset.deleteMany(),
    prisma.adminUser.deleteMany(),
  ])
}
