import { PrismaNeon } from '@prisma/adapter-neon'
import { env } from '../../src/config/env.js'
import { PrismaClient } from '../../src/generated/prisma/client.js'
import { RESET_LEVELS, type ResetModel } from './reset-levels.js'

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

/** One `deleteMany` per table, by the name listed in RESET_LEVELS. */
function deleteAll(prisma: PrismaClient): Record<ResetModel, () => Promise<unknown>> {
  return {
    auditLog: () => prisma.auditLog.deleteMany(),
    adminSession: () => prisma.adminSession.deleteMany(),
    rateLimitCounter: () => prisma.rateLimitCounter.deleteMany(),
    serviceCategoryTranslation: () => prisma.serviceCategoryTranslation.deleteMany(),
    serviceTranslation: () => prisma.serviceTranslation.deleteMany(),
    servicePriceTranslation: () => prisma.servicePriceTranslation.deleteMany(),
    faqTranslation: () => prisma.faqTranslation.deleteMany(),
    testimonialTranslation: () => prisma.testimonialTranslation.deleteMany(),
    promotionTranslation: () => prisma.promotionTranslation.deleteMany(),
    galleryItemTranslation: () => prisma.galleryItemTranslation.deleteMany(),
    businessProfileTranslation: () => prisma.businessProfileTranslation.deleteMany(),
    inquiry: () => prisma.inquiry.deleteMany(),
    testimonial: () => prisma.testimonial.deleteMany(),
    servicePrice: () => prisma.servicePrice.deleteMany(),
    galleryItem: () => prisma.galleryItem.deleteMany(),
    promotion: () => prisma.promotion.deleteMany(),
    article: () => prisma.article.deleteMany(),
    faq: () => prisma.faq.deleteMany(),
    operatingHour: () => prisma.operatingHour.deleteMany(),
    serviceArea: () => prisma.serviceArea.deleteMany(),
    businessProfile: () => prisma.businessProfile.deleteMany(),
    service: () => prisma.service.deleteMany(),
    outlet: () => prisma.outlet.deleteMany(),
    serviceCategory: () => prisma.serviceCategory.deleteMany(),
    mediaAsset: () => prisma.mediaAsset.deleteMany(),
    adminUser: () => prisma.adminUser.deleteMany(),
  }
}

/**
 * Empties every table with `deleteMany` (never TRUNCATE, spec §9.1). The Neon test branch is a
 * network round trip away, and a reset runs before every integration test, so the tables are emptied
 * in a few levels (see RESET_LEVELS) with the tables of a level in parallel: 4 sequential round
 * trips instead of the 19 of one transaction with 17 statements. It is not atomic, which a reset
 * does not need: if it fails halfway, the next test's reset finishes the job.
 */
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  const deleters = deleteAll(prisma)
  for (const level of RESET_LEVELS) {
    await Promise.all(level.map((model) => deleters[model]()))
  }
}
