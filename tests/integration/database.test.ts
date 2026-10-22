import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { seedDatabase, seedOwner } from '../../prisma/seed-database.js'
import { mapPrismaError } from '../../src/core/errors/prisma-errors.js'
import { logger } from '../../src/core/logger.js'
import { hashPassword } from '../../src/core/security/password.js'
import { createHealthRepository } from '../../src/modules/health/health.repository.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

// Runs on the Neon `test` branch only (TEST_DATABASE_URL); skipped, with a reason, otherwise.
describe.skipIf(!hasTestDatabase)('database (Neon test branch)', () => {
  let prisma: PrismaClient

  beforeAll(() => {
    prisma = createTestPrisma()
  })

  beforeEach(async () => {
    await resetDatabase(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  const tableCounts = async () => ({
    adminUsers: await prisma.adminUser.count(),
    profiles: await prisma.businessProfile.count(),
    outlets: await prisma.outlet.count(),
    hours: await prisma.operatingHour.count(),
    areas: await prisma.serviceArea.count(),
    categories: await prisma.serviceCategory.count(),
    services: await prisma.service.count(),
    prices: await prisma.servicePrice.count(),
    faqs: await prisma.faq.count(),
    translations: {
      profile: await prisma.businessProfileTranslation.count(),
      categories: await prisma.serviceCategoryTranslation.count(),
      services: await prisma.serviceTranslation.count(),
      prices: await prisma.servicePriceTranslation.count(),
      faqs: await prisma.faqTranslation.count(),
    },
  })

  it('answers SELECT 1 through the health repository', async () => {
    await expect(createHealthRepository(prisma).ping()).resolves.toBeUndefined()
  })

  it('seeds the sample content, and a second run changes nothing', async () => {
    const admin = {
      email: 'owner@example.id',
      passwordHash: await hashPassword('a-long-passphrase'),
    }

    const first = await seedDatabase(prisma, admin, logger)
    const afterFirst = await tableCounts()
    const snapshot = await prisma.service.findMany({ orderBy: { slug: 'asc' } })
    const second = await seedDatabase(prisma, admin, logger)

    expect(afterFirst).toEqual({
      adminUsers: 1,
      profiles: 1,
      outlets: 1,
      hours: 7,
      areas: 3,
      categories: 4,
      services: 8,
      prices: 9,
      faqs: 5,
      // Every sample row has an Indonesian (default) and an English text.
      translations: { profile: 2, categories: 8, services: 16, prices: 18, faqs: 10 },
    })
    expect(first.service).toBe(8)
    expect(second).toEqual({})
    expect(await tableCounts()).toEqual(afterFirst)
    expect(await prisma.service.findMany({ orderBy: { slug: 'asc' } })).toEqual(snapshot)
  })

  it('does not overwrite owner edits when seeding again', async () => {
    await seedDatabase(prisma, undefined, logger)
    await prisma.businessProfile.update({ where: { id: 1 }, data: { name: 'Jesi Laundry Edited' } })

    await seedDatabase(prisma, undefined, logger)

    expect((await prisma.businessProfile.findUniqueOrThrow({ where: { id: 1 } })).name).toBe(
      'Jesi Laundry Edited',
    )
  })

  describe('the OWNER-only seed (the only one allowed in production)', () => {
    const admin = async () => ({
      email: 'owner@example.id',
      passwordHash: await hashPassword('a-long-passphrase'),
    })

    it('creates the OWNER and no other row in any table', async () => {
      const created = await seedOwner(prisma, await admin(), logger)

      expect(created).toEqual({ adminUser: 1 })
      expect(await tableCounts()).toEqual({
        adminUsers: 1,
        profiles: 0,
        outlets: 0,
        hours: 0,
        areas: 0,
        categories: 0,
        services: 0,
        prices: 0,
        faqs: 0,
        translations: { profile: 0, categories: 0, services: 0, prices: 0, faqs: 0 },
      })
      expect(await prisma.adminUser.findFirstOrThrow()).toMatchObject({
        email: 'owner@example.id',
        role: 'OWNER',
        isActive: true,
      })
      expect(await prisma.mediaAsset.count()).toBe(0)
      expect(await prisma.testimonial.count()).toBe(0)
      expect(await prisma.promotion.count()).toBe(0)
      expect(await prisma.galleryItem.count()).toBe(0)
    })

    it('is idempotent and never changes an existing account (not even its password)', async () => {
      await seedOwner(prisma, await admin(), logger)
      const before = await prisma.adminUser.findFirstOrThrow()

      const again = await seedOwner(
        prisma,
        { email: 'owner@example.id', passwordHash: await hashPassword('another-passphrase') },
        logger,
      )

      expect(again).toEqual({})
      expect(await prisma.adminUser.count()).toBe(1)
      expect(await prisma.adminUser.findFirstOrThrow()).toEqual(before)
    })

    it('leaves the data of a live database alone', async () => {
      await seedDatabase(prisma, undefined, logger)
      await prisma.businessProfile.update({ where: { id: 1 }, data: { name: 'Nama Asli' } })
      const before = await tableCounts()

      await seedOwner(prisma, await admin(), logger)

      expect(await tableCounts()).toEqual({ ...before, adminUsers: before.adminUsers + 1 })
      expect((await prisma.businessProfile.findUniqueOrThrow({ where: { id: 1 } })).name).toBe(
        'Nama Asli',
      )
    })
  })

  it('creates no admin when no credentials are given', async () => {
    await seedDatabase(prisma, undefined, logger)

    expect(await prisma.adminUser.count()).toBe(0)
  })

  it('stores one translation per language of a service: a duplicate maps to CONFLICT (P2002)', async () => {
    await seedDatabase(prisma, undefined, logger)
    const service = await prisma.service.findFirstOrThrow()

    const error: unknown = await prisma.serviceTranslation
      .create({ data: { serviceId: service.id, locale: 'en', name: 'Dup', summary: 'duplicate' } })
      .catch((caught: unknown) => caught)

    expect(mapPrismaError(error)).toMatchObject({ code: 'CONFLICT', status: 409 })
  })

  it('stores a language as a plain string: a new language needs no migration', async () => {
    await seedDatabase(prisma, undefined, logger)
    const service = await prisma.service.findFirstOrThrow()

    const created = await prisma.serviceTranslation.create({
      data: { serviceId: service.id, locale: 'fr', name: 'Lavage', summary: 'Lavé et repassé' },
    })

    expect(created.locale).toBe('fr')
  })

  it('has an Indonesian and an English text on every sample row', async () => {
    await seedDatabase(prisma, undefined, logger)

    const services = await prisma.service.findMany({ include: { translations: true } })

    for (const service of services) {
      expect(service.translations.map((text) => text.locale).sort()).toEqual(['en', 'id'])
    }
  })

  it('deletes the translations together with their row', async () => {
    await seedDatabase(prisma, undefined, logger)
    await prisma.faq.deleteMany()
    await prisma.service.deleteMany()

    expect(await prisma.faqTranslation.count()).toBe(0)
    expect(await prisma.serviceTranslation.count()).toBe(0)
    expect(await prisma.servicePriceTranslation.count()).toBe(0)
  })

  it('stores a unique service slug once: a duplicate maps to CONFLICT (P2002)', async () => {
    await seedDatabase(prisma, undefined, logger)
    const category = await prisma.serviceCategory.findFirstOrThrow()

    const error: unknown = await prisma.service
      .create({
        data: {
          categoryId: category.id,
          slug: 'bed-cover',
          translations: { create: [{ locale: 'id', name: 'Dup', summary: 'duplicate' }] },
        },
      })
      .catch((caught: unknown) => caught)

    expect(mapPrismaError(error)).toMatchObject({ code: 'CONFLICT', status: 409 })
  })

  it('refuses to delete a category that still has services: CONFLICT (P2003, Restrict)', async () => {
    await seedDatabase(prisma, undefined, logger)
    const category = await prisma.serviceCategory.findFirstOrThrow({ where: { slug: 'kiloan' } })

    const error: unknown = await prisma.serviceCategory
      .delete({ where: { id: category.id } })
      .catch((caught: unknown) => caught)

    expect(mapPrismaError(error)).toMatchObject({ code: 'CONFLICT', status: 409 })
  })

  it('maps updating a missing row to NOT_FOUND (P2025)', async () => {
    const error: unknown = await prisma.faq
      .update({
        where: { id: '0192f3a4-5b6c-7d8e-9f01-23456789abcd' },
        data: { isPublished: false },
      })
      .catch((caught: unknown) => caught)

    expect(mapPrismaError(error)).toMatchObject({ code: 'NOT_FOUND', status: 404 })
  })

  it('cascades a price delete with its service (onDelete Cascade)', async () => {
    await seedDatabase(prisma, undefined, logger)
    const service = await prisma.service.findFirstOrThrow({ where: { slug: 'cuci-setrika' } })

    await prisma.service.delete({ where: { id: service.id } })

    expect(await prisma.servicePrice.count({ where: { serviceId: service.id } })).toBe(0)
  })
})
