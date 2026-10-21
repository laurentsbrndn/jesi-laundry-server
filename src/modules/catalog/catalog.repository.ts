import type { PrismaClient } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type CatalogClient = Pick<PrismaClient, 'serviceCategory' | 'service' | 'servicePrice'>

/** Hard cap for lists that have no public pagination. */
const MAX_ROWS = 100

const priceSelect = {
  where: { isActive: true },
  orderBy: { sortOrder: 'asc' },
  select: {
    label: true,
    unit: true,
    price: true,
    isStartingPrice: true,
    minQuantity: true,
    turnaroundHours: true,
    note: true,
  },
} as const

const serviceCardSelect = {
  name: true,
  slug: true,
  summary: true,
  isFeatured: true,
  image: { select: mediaSelect },
  prices: priceSelect,
} as const

const serviceSelect = {
  ...serviceCardSelect,
  category: { select: { name: true, slug: true } },
} as const

export interface ServiceFilter {
  categorySlug?: string
  featured?: boolean
  skip: number
  take: number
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
    findActiveCategories() {
      return client.serviceCategory.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        take: MAX_ROWS,
        select: {
          name: true,
          slug: true,
          description: true,
          services: {
            where: { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
            take: MAX_ROWS,
            select: serviceCardSelect,
          },
        },
      })
    },

    async findServices(filter: ServiceFilter) {
      const where = publicServiceWhere(filter)
      const [items, total] = await Promise.all([
        client.service.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          skip: filter.skip,
          take: filter.take,
          select: serviceSelect,
        }),
        client.service.count({ where }),
      ])
      return { items, total }
    },

    findServiceBySlug(slug: string) {
      return client.service.findFirst({
        where: { slug, ...publicServiceWhere({}) },
        select: { ...serviceSelect, description: true },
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

    findFeaturedServices(limit: number) {
      return client.service.findMany({
        where: publicServiceWhere({ featured: true }),
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        take: limit,
        select: serviceSelect,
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
