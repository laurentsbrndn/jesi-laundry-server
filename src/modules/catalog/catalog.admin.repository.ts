import type { DbTransaction } from '../../core/db/transaction.js'
import type { PriceUnit } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type CatalogDb = Pick<DbTransaction, 'serviceCategory' | 'service' | 'servicePrice'>

/** How many services are listed in the details of a refused category delete. */
export const MAX_BLOCKING_SERVICES = 50

const categorySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { services: true } },
} as const

const serviceSelect = {
  id: true,
  categoryId: true,
  name: true,
  slug: true,
  summary: true,
  description: true,
  imageId: true,
  isFeatured: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, slug: true, isActive: true } },
  image: { select: mediaSelect },
  _count: { select: { prices: { where: { isActive: true } } } },
} as const

const priceSelect = {
  id: true,
  serviceId: true,
  label: true,
  unit: true,
  price: true,
  isStartingPrice: true,
  minQuantity: true,
  turnaroundHours: true,
  note: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const

export interface CategoryData {
  name: string
  slug: string
  description?: string | null
  isActive: boolean
  sortOrder: number
}

export type CategoryChanges = Partial<Omit<CategoryData, 'sortOrder'>>

export interface ServiceData {
  categoryId: string
  name: string
  slug: string
  summary: string
  description?: string | null
  imageId?: string | null
  isFeatured: boolean
  isActive: boolean
  sortOrder: number
}

export type ServiceChanges = Partial<Omit<ServiceData, 'sortOrder'>> & { sortOrder?: number }

export interface PriceData {
  label: string
  unit: PriceUnit
  price: number
  isStartingPrice: boolean
  minQuantity?: number | null
  turnaroundHours?: number | null
  note?: string | null
  isActive: boolean
  sortOrder: number
}

export type PriceChanges = Partial<Omit<PriceData, 'sortOrder'>>

export function createCatalogAdminRepository(client: CatalogDb) {
  return {
    // Categories

    async findCategoryPage(filter: { q?: string; isActive?: boolean; skip: number; take: number }) {
      const where = {
        ...(filter.isActive !== undefined && { isActive: filter.isActive }),
        ...(filter.q !== undefined && {
          OR: [
            { name: { contains: filter.q, mode: 'insensitive' as const } },
            { slug: { contains: filter.q, mode: 'insensitive' as const } },
          ],
        }),
      }
      const [items, total] = await Promise.all([
        client.serviceCategory.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          skip: filter.skip,
          take: filter.take,
          select: categorySelect,
        }),
        client.serviceCategory.count({ where }),
      ])
      return { items, total }
    },

    findCategory(id: string, tx?: CatalogDb) {
      return (tx ?? client).serviceCategory.findUnique({ where: { id }, select: categorySelect })
    },

    async categorySlugTaken(slug: string, exceptId: string | undefined, tx: CatalogDb) {
      const row = await tx.serviceCategory.findFirst({
        where: { slug, ...(exceptId !== undefined && { id: { not: exceptId } }) },
        select: { id: true },
      })
      return row !== null
    },

    async nextCategorySortOrder(tx: CatalogDb): Promise<number> {
      const result = await tx.serviceCategory.aggregate({ _max: { sortOrder: true } })
      return (result._max.sortOrder ?? 0) + 1
    },

    createCategory(data: CategoryData, tx: CatalogDb) {
      return tx.serviceCategory.create({ data, select: categorySelect })
    },

    updateCategory(id: string, data: CategoryChanges, tx: CatalogDb) {
      return tx.serviceCategory.update({ where: { id }, data, select: categorySelect })
    },

    async deleteCategory(id: string, tx: CatalogDb): Promise<void> {
      await tx.serviceCategory.delete({ where: { id }, select: { id: true } })
    },

    findServicesOfCategory(categoryId: string, tx: CatalogDb) {
      return tx.service.findMany({
        where: { categoryId },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        take: MAX_BLOCKING_SERVICES,
        select: { id: true, name: true },
      })
    },

    async findExistingCategoryIds(ids: readonly string[], tx: CatalogDb): Promise<string[]> {
      const rows = await tx.serviceCategory.findMany({
        where: { id: { in: [...ids] } },
        select: { id: true },
      })
      return rows.map((row) => row.id)
    },

    async setCategorySortOrder(id: string, sortOrder: number, tx: CatalogDb): Promise<void> {
      await tx.serviceCategory.update({ where: { id }, data: { sortOrder }, select: { id: true } })
    },

    // Services

    async findServicePage(filter: {
      q?: string
      categoryId?: string
      isActive?: boolean
      isFeatured?: boolean
      skip: number
      take: number
    }) {
      const where = {
        ...(filter.categoryId !== undefined && { categoryId: filter.categoryId }),
        ...(filter.isActive !== undefined && { isActive: filter.isActive }),
        ...(filter.isFeatured !== undefined && { isFeatured: filter.isFeatured }),
        ...(filter.q !== undefined && {
          OR: [
            { name: { contains: filter.q, mode: 'insensitive' as const } },
            { slug: { contains: filter.q, mode: 'insensitive' as const } },
          ],
        }),
      }
      const [items, total] = await Promise.all([
        client.service.findMany({
          where,
          orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { name: 'asc' }],
          skip: filter.skip,
          take: filter.take,
          select: serviceSelect,
        }),
        client.service.count({ where }),
      ])
      return { items, total }
    },

    findService(id: string, tx?: CatalogDb) {
      return (tx ?? client).service.findUnique({ where: { id }, select: serviceSelect })
    },

    findServiceDetail(id: string, tx?: CatalogDb) {
      return (tx ?? client).service.findUnique({
        where: { id },
        select: {
          ...serviceSelect,
          prices: { orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }], select: priceSelect },
        },
      })
    },

    async serviceSlugTaken(slug: string, exceptId: string | undefined, tx: CatalogDb) {
      const row = await tx.service.findFirst({
        where: { slug, ...(exceptId !== undefined && { id: { not: exceptId } }) },
        select: { id: true },
      })
      return row !== null
    },

    async nextServiceSortOrder(categoryId: string, tx: CatalogDb): Promise<number> {
      const result = await tx.service.aggregate({
        where: { categoryId },
        _max: { sortOrder: true },
      })
      return (result._max.sortOrder ?? 0) + 1
    },

    createService(data: ServiceData, tx: CatalogDb) {
      return tx.service.create({ data, select: serviceSelect })
    },

    updateService(id: string, data: ServiceChanges, tx: CatalogDb) {
      return tx.service.update({ where: { id }, data, select: serviceSelect })
    },

    async deleteService(id: string, tx: CatalogDb): Promise<void> {
      await tx.service.delete({ where: { id }, select: { id: true } })
    },

    async findServiceIdsOfCategory(
      categoryId: string,
      ids: readonly string[],
      tx: CatalogDb,
    ): Promise<string[]> {
      const rows = await tx.service.findMany({
        where: { categoryId, id: { in: [...ids] } },
        select: { id: true },
      })
      return rows.map((row) => row.id)
    },

    async setServiceSortOrder(id: string, sortOrder: number, tx: CatalogDb): Promise<void> {
      await tx.service.update({ where: { id }, data: { sortOrder }, select: { id: true } })
    },

    /** Used for the "active service without an active price" warning. */
    countActivePrices(serviceId: string, tx: CatalogDb): Promise<number> {
      return tx.servicePrice.count({ where: { serviceId, isActive: true } })
    },

    // Prices

    findPrices(serviceId: string, tx?: CatalogDb) {
      return (tx ?? client).servicePrice.findMany({
        where: { serviceId },
        orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }],
        select: priceSelect,
      })
    },

    findPrice(id: string, tx?: CatalogDb) {
      return (tx ?? client).servicePrice.findUnique({ where: { id }, select: priceSelect })
    },

    async priceLabelTaken(
      serviceId: string,
      label: string,
      exceptId: string | undefined,
      tx: CatalogDb,
    ) {
      const row = await tx.servicePrice.findFirst({
        where: {
          serviceId,
          label: { equals: label, mode: 'insensitive' },
          ...(exceptId !== undefined && { id: { not: exceptId } }),
        },
        select: { id: true },
      })
      return row !== null
    },

    async nextPriceSortOrder(serviceId: string, tx: CatalogDb): Promise<number> {
      const result = await tx.servicePrice.aggregate({
        where: { serviceId },
        _max: { sortOrder: true },
      })
      return (result._max.sortOrder ?? 0) + 1
    },

    createPrice(serviceId: string, data: PriceData, tx: CatalogDb) {
      return tx.servicePrice.create({ data: { serviceId, ...data }, select: priceSelect })
    },

    updatePrice(id: string, data: PriceChanges, tx: CatalogDb) {
      return tx.servicePrice.update({ where: { id }, data, select: priceSelect })
    },

    async deletePrice(id: string, tx: CatalogDb): Promise<void> {
      await tx.servicePrice.delete({ where: { id }, select: { id: true } })
    },

    async findPriceIdsOfService(
      serviceId: string,
      ids: readonly string[],
      tx: CatalogDb,
    ): Promise<string[]> {
      const rows = await tx.servicePrice.findMany({
        where: { serviceId, id: { in: [...ids] } },
        select: { id: true },
      })
      return rows.map((row) => row.id)
    },

    async setPriceSortOrder(id: string, sortOrder: number, tx: CatalogDb): Promise<void> {
      await tx.servicePrice.update({ where: { id }, data: { sortOrder }, select: { id: true } })
    },
  }
}

export type CatalogAdminRepository = ReturnType<typeof createCatalogAdminRepository>
export type CategoryAdminRow = NonNullable<
  Awaited<ReturnType<CatalogAdminRepository['findCategory']>>
>
export type ServiceAdminRow = NonNullable<
  Awaited<ReturnType<CatalogAdminRepository['findService']>>
>
export type ServiceAdminDetailRow = NonNullable<
  Awaited<ReturnType<CatalogAdminRepository['findServiceDetail']>>
>
export type PriceAdminRow = NonNullable<Awaited<ReturnType<CatalogAdminRepository['findPrice']>>>
