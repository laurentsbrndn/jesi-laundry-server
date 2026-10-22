import { defaultTranslation, toTranslationMap } from '../../core/i18n/pick.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type {
  CategoryAdminRow,
  PriceAdminRow,
  ServiceAdminDetailRow,
  ServiceAdminRow,
} from './catalog.admin.repository.js'

export interface CategoryTextDto {
  name: string
  description: string | null
}

export interface ServiceTextDto {
  name: string
  summary: string
  description: string | null
}

export interface PriceTextDto {
  label: string
  note: string | null
}

export interface CategoryAdminDto {
  id: string
  slug: string
  /** Every language that has a translation, keyed by language code. */
  translations: Record<string, CategoryTextDto>
  isActive: boolean
  sortOrder: number
  serviceCount: number
  /** ISO 8601 UTC. */
  createdAt: string
  updatedAt: string
}

export interface PriceAdminDto {
  id: string
  serviceId: string
  translations: Record<string, PriceTextDto>
  unit: string
  /** Integer Rupiah; 0 means free. */
  price: number
  isStartingPrice: boolean
  minQuantity: number | null
  turnaroundHours: number | null
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface ServiceAdminDto {
  id: string
  categoryId: string
  /** `name` is in the default language. */
  category: { id: string; name: string; slug: string; isActive: boolean }
  slug: string
  translations: Record<string, ServiceTextDto>
  imageId: string | null
  image: MediaDto | null
  isFeatured: boolean
  isActive: boolean
  sortOrder: number
  activePriceCount: number
  createdAt: string
  updatedAt: string
}

export interface ServiceAdminDetailDto extends ServiceAdminDto {
  prices: PriceAdminDto[]
}

export function toCategoryAdminDto(row: CategoryAdminRow): CategoryAdminDto {
  return {
    id: row.id,
    slug: row.slug,
    translations: toTranslationMap(row.translations, (text) => ({
      name: text.name,
      description: text.description,
    })),
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    serviceCount: row._count.services,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function toPriceAdminDto(row: PriceAdminRow): PriceAdminDto {
  return {
    id: row.id,
    serviceId: row.serviceId,
    translations: toTranslationMap(row.translations, (text) => ({
      label: text.label,
      note: text.note,
    })),
    unit: row.unit,
    price: row.price,
    isStartingPrice: row.isStartingPrice,
    minQuantity: row.minQuantity,
    turnaroundHours: row.turnaroundHours,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function toServiceAdminDto(row: ServiceAdminRow): ServiceAdminDto {
  return {
    id: row.id,
    categoryId: row.categoryId,
    category: {
      id: row.category.id,
      name: defaultTranslation(row.category.translations)?.name ?? '',
      slug: row.category.slug,
      isActive: row.category.isActive,
    },
    slug: row.slug,
    translations: toTranslationMap(row.translations, (text) => ({
      name: text.name,
      summary: text.summary,
      description: text.description,
    })),
    imageId: row.imageId,
    image: toNullableMediaDto(row.image),
    isFeatured: row.isFeatured,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    activePriceCount: row._count.prices,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function toServiceAdminDetailDto(row: ServiceAdminDetailRow): ServiceAdminDetailDto {
  return { ...toServiceAdminDto(row), prices: row.prices.map(toPriceAdminDto) }
}
