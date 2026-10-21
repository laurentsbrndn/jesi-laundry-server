import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type {
  CategoryAdminRow,
  PriceAdminRow,
  ServiceAdminDetailRow,
  ServiceAdminRow,
} from './catalog.admin.repository.js'

export interface CategoryAdminDto {
  id: string
  name: string
  slug: string
  description: string | null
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
  label: string
  unit: string
  /** Integer Rupiah; 0 means free. */
  price: number
  isStartingPrice: boolean
  minQuantity: number | null
  turnaroundHours: number | null
  note: string | null
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface ServiceAdminDto {
  id: string
  categoryId: string
  category: { id: string; name: string; slug: string; isActive: boolean }
  name: string
  slug: string
  summary: string
  description: string | null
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
    name: row.name,
    slug: row.slug,
    description: row.description,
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
    label: row.label,
    unit: row.unit,
    price: row.price,
    isStartingPrice: row.isStartingPrice,
    minQuantity: row.minQuantity,
    turnaroundHours: row.turnaroundHours,
    note: row.note,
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
      name: row.category.name,
      slug: row.category.slug,
      isActive: row.category.isActive,
    },
    name: row.name,
    slug: row.slug,
    summary: row.summary,
    description: row.description,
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
