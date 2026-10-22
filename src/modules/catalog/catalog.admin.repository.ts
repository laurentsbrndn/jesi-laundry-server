import type { DbTransaction } from '../../core/db/transaction.js'
import { DEFAULT_LOCALE } from '../../core/i18n/locales.js'
import { definedFields } from '../../core/utils/object.js'
import type { PriceUnit } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type CatalogDb = Pick<
  DbTransaction,
  | 'serviceCategory'
  | 'service'
  | 'servicePrice'
  | 'serviceCategoryTranslation'
  | 'serviceTranslation'
  | 'servicePriceTranslation'
>

/** Only the default-language name, to label a category inside a service. */
const defaultNameSelect = {
  where: { locale: DEFAULT_LOCALE },
  select: { locale: true, name: true },
} as const

/** How many services are listed in the details of a refused category delete. */
export const MAX_BLOCKING_SERVICES = 50

const categorySelect = {
  id: true,
  slug: true,
  translations: { select: { locale: true, name: true, description: true } },
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { services: true } },
} as const

const serviceSelect = {
  id: true,
  categoryId: true,
  slug: true,
  translations: { select: { locale: true, name: true, summary: true, description: true } },
  imageId: true,
  isFeatured: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  category: {
    select: { id: true, slug: true, isActive: true, translations: defaultNameSelect },
  },
  image: { select: mediaSelect },
  _count: { select: { prices: { where: { isActive: true } } } },
} as const

const priceSelect = {
  id: true,
  serviceId: true,
  translations: { select: { locale: true, label: true, note: true } },
  unit: true,
  price: true,
  isStartingPrice: true,
  minQuantity: true,
  turnaroundHours: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const

export interface CategoryText {
  name: string
  description?: string | null | undefined
}

export interface ServiceText {
  name: string
  summary: string
  description?: string | null | undefined
}

export interface PriceText {
  label: string
  note?: string | null | undefined
}

export interface CategoryData {
  slug: string
  isActive: boolean
  sortOrder: number
  translations: Record<string, CategoryText>
}

export type CategoryChanges = Partial<{ slug: string; isActive: boolean }>

export interface ServiceData {
  categoryId: string
  slug: string
  imageId?: string | null
  isFeatured: boolean
  isActive: boolean
  sortOrder: number
  translations: Record<string, ServiceText>
}

export type ServiceChanges = Partial<Omit<ServiceData, 'sortOrder' | 'translations'>> & {
  sortOrder?: number
}

export interface PriceData {
  unit: PriceUnit
  price: number
  isStartingPrice: boolean
  minQuantity?: number | null
  turnaroundHours?: number | null
  isActive: boolean
  sortOrder: number
  translations: Record<string, PriceText>
}

export type PriceChanges = Partial<Omit<PriceData, 'sortOrder' | 'translations'>>

const categoryTextData = (text: CategoryText) => ({
  name: text.name,
  ...definedFields({ description: text.description }),
})
const serviceTextData = (text: ServiceText) => ({
  name: text.name,
  summary: text.summary,
  ...definedFields({ description: text.description }),
})
const priceTextData = (text: PriceText) => ({
  label: text.label,
  ...definedFields({ note: text.note }),
})

/** `translations: { create }` of a new row: one row per language. */
const createTexts = <T, D>(map: Record<string, T>, data: (text: T) => D) => ({
  create: Object.entries(map).map(([locale, text]) => ({ locale, ...data(text) })),
})

export function createCatalogAdminRepository(client: CatalogDb) {
  return {
    // Categories

    async findCategoryPage(filter: { q?: string; isActive?: boolean; skip: number; take: number }) {
      const where = {
        ...(filter.isActive !== undefined && { isActive: filter.isActive }),
        ...(filter.q !== undefined && {
          OR: [
            {
              translations: {
                some: { name: { contains: filter.q, mode: 'insensitive' as const } },
              },
            },
            { slug: { contains: filter.q, mode: 'insensitive' as const } },
          ],
        }),
      }
      const [items, total] = await Promise.all([
        client.serviceCategory.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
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

    createCategory({ translations, ...data }: CategoryData, tx: CatalogDb) {
      return tx.serviceCategory.create({
        data: { ...data, translations: createTexts(translations, categoryTextData) },
        select: categorySelect,
      })
    },

    updateCategory(
      id: string,
      data: CategoryChanges,
      translations: Record<string, CategoryText> | undefined,
      tx: CatalogDb,
    ) {
      return tx.serviceCategory.update({
        where: { id },
        data: {
          ...data,
          ...(translations !== undefined && {
            translations: {
              upsert: Object.entries(translations).map(([locale, text]) => ({
                where: { categoryId_locale: { categoryId: id, locale } },
                create: { locale, ...categoryTextData(text) },
                update: definedFields({ name: text.name, description: text.description }),
              })),
            },
          }),
        },
        select: categorySelect,
      })
    },

    async deleteCategoryTranslation(id: string, locale: string, tx: CatalogDb): Promise<number> {
      const result = await tx.serviceCategoryTranslation.deleteMany({
        where: { categoryId: id, locale },
      })
      return result.count
    },

    async deleteCategory(id: string, tx: CatalogDb): Promise<void> {
      await tx.serviceCategory.delete({ where: { id }, select: { id: true } })
    },

    findServicesOfCategory(categoryId: string, tx: CatalogDb) {
      return tx.service.findMany({
        where: { categoryId },
        orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
        take: MAX_BLOCKING_SERVICES,
        select: { id: true, translations: defaultNameSelect },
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
            {
              translations: {
                some: { name: { contains: filter.q, mode: 'insensitive' as const } },
              },
            },
            { slug: { contains: filter.q, mode: 'insensitive' as const } },
          ],
        }),
      }
      const [items, total] = await Promise.all([
        client.service.findMany({
          where,
          orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { slug: 'asc' }],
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
          prices: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], select: priceSelect },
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

    createService({ translations, ...data }: ServiceData, tx: CatalogDb) {
      return tx.service.create({
        data: { ...data, translations: createTexts(translations, serviceTextData) },
        select: serviceSelect,
      })
    },

    updateService(
      id: string,
      data: ServiceChanges,
      translations: Record<string, ServiceText> | undefined,
      tx: CatalogDb,
    ) {
      return tx.service.update({
        where: { id },
        data: {
          ...data,
          ...(translations !== undefined && {
            translations: {
              upsert: Object.entries(translations).map(([locale, text]) => ({
                where: { serviceId_locale: { serviceId: id, locale } },
                create: { locale, ...serviceTextData(text) },
                update: definedFields({
                  name: text.name,
                  summary: text.summary,
                  description: text.description,
                }),
              })),
            },
          }),
        },
        select: serviceSelect,
      })
    },

    async deleteServiceTranslation(id: string, locale: string, tx: CatalogDb): Promise<number> {
      const result = await tx.serviceTranslation.deleteMany({ where: { serviceId: id, locale } })
      return result.count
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
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        select: priceSelect,
      })
    },

    findPrice(id: string, tx?: CatalogDb) {
      return (tx ?? client).servicePrice.findUnique({ where: { id }, select: priceSelect })
    },

    /** Is `label` used (ignoring letter case) by another price of the service, in the same language? */
    async priceLabelTaken(
      serviceId: string,
      locale: string,
      label: string,
      exceptId: string | undefined,
      tx: CatalogDb,
    ) {
      const row = await tx.servicePriceTranslation.findFirst({
        where: {
          locale,
          label: { equals: label, mode: 'insensitive' },
          servicePrice: { serviceId, ...(exceptId !== undefined && { id: { not: exceptId } }) },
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

    createPrice(serviceId: string, { translations, ...data }: PriceData, tx: CatalogDb) {
      return tx.servicePrice.create({
        data: { serviceId, ...data, translations: createTexts(translations, priceTextData) },
        select: priceSelect,
      })
    },

    updatePrice(
      id: string,
      data: PriceChanges,
      translations: Record<string, PriceText> | undefined,
      tx: CatalogDb,
    ) {
      return tx.servicePrice.update({
        where: { id },
        data: {
          ...data,
          ...(translations !== undefined && {
            translations: {
              upsert: Object.entries(translations).map(([locale, text]) => ({
                where: { servicePriceId_locale: { servicePriceId: id, locale } },
                create: { locale, ...priceTextData(text) },
                update: definedFields({ label: text.label, note: text.note }),
              })),
            },
          }),
        },
        select: priceSelect,
      })
    },

    async deletePriceTranslation(id: string, locale: string, tx: CatalogDb): Promise<number> {
      const result = await tx.servicePriceTranslation.deleteMany({
        where: { servicePriceId: id, locale },
      })
      return result.count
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
