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

/**
 * Prisma's default interactive transaction timeout (5 s) is too short for 17 round trips to the
 * remote Neon test branch, so reset gets a longer one. The array form of `$transaction` accepts
 * no timeout options, hence the interactive form.
 */
const RESET_TRANSACTION_OPTIONS = { maxWait: 30_000, timeout: 30_000 } as const

/** Deletes all rows in FK-safe order (children first). Never TRUNCATE (spec §9.1). */
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.auditLog.deleteMany()
    await tx.adminSession.deleteMany()
    await tx.inquiry.deleteMany()
    await tx.testimonial.deleteMany()
    await tx.servicePrice.deleteMany()
    await tx.service.deleteMany()
    await tx.serviceCategory.deleteMany()
    await tx.galleryItem.deleteMany()
    await tx.promotion.deleteMany()
    await tx.article.deleteMany()
    await tx.faq.deleteMany()
    await tx.operatingHour.deleteMany()
    await tx.serviceArea.deleteMany()
    await tx.businessProfile.deleteMany()
    await tx.outlet.deleteMany()
    await tx.mediaAsset.deleteMany()
    await tx.adminUser.deleteMany()
  }, RESET_TRANSACTION_OPTIONS)
}
