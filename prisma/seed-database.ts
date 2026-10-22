import type { Logger } from 'pino'
import type { PrismaClient } from '../src/generated/prisma/client.js'
import {
  BUSINESS_PROFILE,
  CATEGORIES,
  FAQS,
  OPERATING_HOURS,
  PRIMARY_OUTLET,
  SERVICE_AREAS,
  SERVICES,
} from './seed-data.js'

export interface SeedAdmin {
  email: string
  passwordHash: string
}

export type SeedSummary = Record<string, number>

const summaryCounter =
  (created: SeedSummary) =>
  (entity: string, amount = 1) => {
    created[entity] = (created[entity] ?? 0) + amount
  }

/**
 * Creates the first OWNER account and nothing else. This is the only thing a production database is
 * ever seeded with. Idempotent: an account with this email is left exactly as it is (its password is
 * never changed here; use `npm run admin:reset-password` for that).
 */
export async function seedOwner(
  prisma: PrismaClient,
  admin: SeedAdmin,
  logger: Logger,
): Promise<SeedSummary> {
  const created: SeedSummary = {}
  if ((await prisma.adminUser.findUnique({ where: { email: admin.email } })) === null) {
    await prisma.adminUser.create({
      data: { email: admin.email, name: 'Owner', passwordHash: admin.passwordHash, role: 'OWNER' },
    })
    summaryCounter(created)('adminUser')
    logger.info('Seed: created the OWNER account')
  } else {
    logger.info('Seed: an account with this email already exists, nothing to do')
  }
  return created
}

/**
 * Inserts SAMPLE content with placeholder contact data and prices: for local development only, never
 * for production (the seed command refuses that). Idempotent and never destructive: a row is created
 * only when it is missing, and existing rows are never updated, so edits survive repeated runs.
 */
export async function seedSampleContent(
  prisma: PrismaClient,
  logger: Logger,
): Promise<SeedSummary> {
  const created: SeedSummary = {}
  const count = summaryCounter(created)

  if ((await prisma.businessProfile.findUnique({ where: { id: 1 } })) === null) {
    await prisma.businessProfile.create({ data: { id: 1, ...BUSINESS_PROFILE } })
    count('businessProfile')
  }

  let outlet = await prisma.outlet.findFirst({ where: { isPrimary: true } })
  if (outlet === null) {
    outlet = await prisma.outlet.create({ data: { ...PRIMARY_OUTLET } })
    count('outlet')
  }

  for (const hours of OPERATING_HOURS) {
    const key = { outletId_dayOfWeek: { outletId: outlet.id, dayOfWeek: hours.dayOfWeek } }
    if ((await prisma.operatingHour.findUnique({ where: key })) === null) {
      await prisma.operatingHour.create({ data: { outletId: outlet.id, ...hours } })
      count('operatingHour')
    }
  }

  for (const area of SERVICE_AREAS) {
    const key = { outletId_name: { outletId: outlet.id, name: area.name } }
    if ((await prisma.serviceArea.findUnique({ where: key })) === null) {
      await prisma.serviceArea.create({ data: { outletId: outlet.id, ...area } })
      count('serviceArea')
    }
  }

  const categoryIds = new Map<string, string>()
  for (const category of CATEGORIES) {
    const existing = await prisma.serviceCategory.findUnique({ where: { slug: category.slug } })
    if (existing === null) {
      const row = await prisma.serviceCategory.create({ data: { ...category } })
      categoryIds.set(category.slug, row.id)
      count('serviceCategory')
    } else {
      categoryIds.set(category.slug, existing.id)
    }
  }

  for (const [index, service] of SERVICES.entries()) {
    if ((await prisma.service.findUnique({ where: { slug: service.slug } })) !== null) continue
    const categoryId = categoryIds.get(service.category)
    if (categoryId === undefined) throw new Error(`Unknown seed category: ${service.category}`)
    // Prices are created with their service, so a re-run never duplicates them.
    await prisma.service.create({
      data: {
        categoryId,
        name: service.name,
        slug: service.slug,
        summary: service.summary,
        isFeatured: service.isFeatured,
        sortOrder: index + 1,
        prices: {
          create: service.prices.map((price, priceIndex) => ({
            ...price,
            sortOrder: priceIndex + 1,
          })),
        },
      },
    })
    count('service')
    created.servicePrice = (created.servicePrice ?? 0) + service.prices.length
  }

  for (const [index, faq] of FAQS.entries()) {
    if ((await prisma.faq.findFirst({ where: { question: faq.question } })) === null) {
      await prisma.faq.create({ data: { ...faq, sortOrder: index + 1 } })
      count('faq')
    }
  }

  logger.info({ created }, Object.keys(created).length === 0 ? 'Seed: nothing to do' : 'Seed done')
  return created
}

/** The development seed: the OWNER (when credentials are given) plus the sample content. */
export async function seedDatabase(
  prisma: PrismaClient,
  admin: SeedAdmin | undefined,
  logger: Logger,
): Promise<SeedSummary> {
  const owner = admin === undefined ? {} : await seedOwner(prisma, admin, logger)
  if (admin === undefined) {
    logger.warn('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are not set: skipping the OWNER admin')
  }
  const sample = await seedSampleContent(prisma, logger)
  const merged: SeedSummary = { ...owner }
  for (const [entity, amount] of Object.entries(sample))
    merged[entity] = (merged[entity] ?? 0) + amount
  return merged
}
