import type { PrismaClient } from '../../generated/prisma/client.js'
import { translationFilter } from '../../core/i18n/pick.js'
import { mediaSelect } from '../media/index.js'

type CatalogClient = Pick<PrismaClient, 'serviceCategory' | 'service' | 'servicePrice'>

/** Hard cap for lists that have no public pagination. */
const MAX_ROWS = 100

const priceSelect = (locale: string) =>
  ({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      unit: true,
      price: true,
      isStartingPrice: true,
      minQuantity: true,
      turnaroundHours: true,
      translations: {
        where: translationFilter(locale),
        select: { locale: true, label: true, note: true },
      },
    },
  }) as const

const serviceCardSelect = (locale: string) =>
  ({
    slug: true,
    isFeatured: true,
    image: { select: mediaSelect },
    prices: priceSelect(locale),
    translations: {
      where: translationFilter(locale),
      select: { locale: true, name: true, summary: true },
    },
  }) as const

const serviceSelect = (locale: string) =>
  ({
    ...serviceCardSelect(locale),
    category: {
      select: {
        slug: true,
        translations: { where: translationFilter(locale), select: { locale: true, name: true } },
      },
    },
  }) as const

export interface ServiceFilter {
  categorySlug?: string
  featured?: boolean
  skip: number
  take: number
  locale: string
}

/** A service is public when it and its category are active. */
function publicServiceWhere(filter: Pick<ServiceFilter, 'categorySlug' | 'featured'>) {
  return {
    isActive: true,
    category: {
      isActive: true,
      ...(filter.categorySlug !== undefined && { slug: filter.categorySlug }),
    },
    ...(filter.featured !== undefined && { isFeatured: filter.featured }),
  }
}

export function createCatalogRepository(client: CatalogClient) {
  return {
    findActiveCategories(locale: string) {
      return client.serviceCategory.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
        take: MAX_ROWS,
        select: {
          slug: true,
          translations: {
            where: translationFilter(locale),
            select: { locale: true, name: true, description: true },
          },
          services: {
            where: { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
            take: MAX_ROWS,
            select: serviceCardSelect(locale),
          },
        },
      })
    },

    async findServices(filter: ServiceFilter) {
      const where = publicServiceWhere(filter)
      const [items, total] = await Promise.all([
        client.service.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
          skip: filter.skip,
          take: filter.take,
          select: serviceSelect(filter.locale),
        }),
        client.service.count({ where }),
      ])
      return { items, total }
    },

    findServiceBySlug(slug: string, locale: string) {
      const card = serviceSelect(locale)
      return client.service.findFirst({
        where: { slug, ...publicServiceWhere({}) },
        select: {
          ...card,
          translations: {
            where: translationFilter(locale),
            select: { locale: true, name: true, summary: true, description: true },
          },
        },
      })
    },

    /** Id of a public service, for modules that reference services by slug. */
    async findPublicServiceId(slug: string): Promise<string | null> {
      const row = await client.service.findFirst({
        where: { slug, ...publicServiceWhere({}) },
        select: { id: true },
      })
      return row === null ? null : row.id
    },

    findFeaturedServices(limit: number, locale: string) {
      return client.service.findMany({
        where: publicServiceWhere({ featured: true }),
        orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
        take: limit,
        select: serviceSelect(locale),
      })
    },

    /** Lowest and highest active price in Rupiah, across public services. */
    async findPriceRange(): Promise<{ min: number; max: number } | null> {
      const result = await client.servicePrice.aggregate({
        where: { isActive: true, service: publicServiceWhere({}) },
        _min: { price: true },
        _max: { price: true },
      })
      const min = result._min.price
      const max = result._max.price
      return min === null || max === null ? null : { min, max }
    },
  }
}

export type CatalogRepository = ReturnType<typeof createCatalogRepository>
export type CategoryRow = Awaited<ReturnType<CatalogRepository['findActiveCategories']>>[number]
export type ServiceRow = Awaited<ReturnType<CatalogRepository['findFeaturedServices']>>[number]
export type ServiceDetailRow = NonNullable<
  Awaited<ReturnType<CatalogRepository['findServiceBySlug']>>
>
