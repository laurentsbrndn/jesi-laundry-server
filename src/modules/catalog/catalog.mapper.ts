import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { CategoryRow, ServiceDetailRow, ServiceRow } from './catalog.repository.js'

type PriceRow = ServiceRow['prices'][number]

export interface PriceDto {
  label: string
  unit: string
  /** Integer Rupiah. */
  price: number
  isStartingPrice: boolean
  minQuantity: number | null
  turnaroundHours: number | null
  note: string | null
}

export interface ServiceCardDto {
  name: string
  slug: string
  summary: string
  isFeatured: boolean
  image: MediaDto | null
  prices: PriceDto[]
}

export interface ServiceDto extends ServiceCardDto {
  category: { name: string; slug: string }
}

export interface ServiceDetailDto extends ServiceDto {
  description: string | null
}

export interface CategoryDto {
  name: string
  slug: string
  description: string | null
  services: ServiceCardDto[]
}

function toPriceDto(row: PriceRow): PriceDto {
  return {
    label: row.label,
    unit: row.unit,
    price: row.price,
    isStartingPrice: row.isStartingPrice,
    minQuantity: row.minQuantity,
    turnaroundHours: row.turnaroundHours,
    note: row.note,
  }
}

type CardRow = CategoryRow['services'][number]

function toServiceCardDto(row: CardRow): ServiceCardDto {
  return {
    name: row.name,
    slug: row.slug,
    summary: row.summary,
    isFeatured: row.isFeatured,
    image: toNullableMediaDto(row.image),
    prices: row.prices.map(toPriceDto),
  }
}

export function toServiceDto(row: ServiceRow): ServiceDto {
  return {
    ...toServiceCardDto(row),
    category: { name: row.category.name, slug: row.category.slug },
  }
}

export function toServiceDetailDto(row: ServiceDetailRow): ServiceDetailDto {
  return { ...toServiceDto(row), description: row.description }
}

export function toCategoryDto(row: CategoryRow): CategoryDto {
  return {
    name: row.name,
    slug: row.slug,
    description: row.description,
    services: row.services.map(toServiceCardDto),
  }
}
