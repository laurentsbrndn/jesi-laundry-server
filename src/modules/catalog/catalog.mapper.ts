import { createTranslationPicker, type TranslationPicker } from '../../core/i18n/pick.js'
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

/** `fallback` is true when any text of the item is in the default language instead of the requested one. */
export interface ServiceDto extends ServiceCardDto {
  category: { name: string; slug: string }
  fallback: boolean
}

export interface ServiceDetailDto extends ServiceDto {
  description: string | null
}

export interface CategoryDto {
  name: string
  slug: string
  description: string | null
  services: ServiceCardDto[]
  fallback: boolean
}

function toPriceDto(row: PriceRow, picker: TranslationPicker): PriceDto {
  const text = picker.pick(row.translations)
  return {
    label: text.label,
    unit: row.unit,
    price: row.price,
    isStartingPrice: row.isStartingPrice,
    minQuantity: row.minQuantity,
    turnaroundHours: row.turnaroundHours,
    note: text.note,
  }
}

type CardRow = CategoryRow['services'][number]

function toServiceCardDto(row: CardRow, picker: TranslationPicker): ServiceCardDto {
  const text = picker.pick(row.translations)
  return {
    name: text.name,
    slug: row.slug,
    summary: text.summary,
    isFeatured: row.isFeatured,
    image: toNullableMediaDto(row.image),
    prices: row.prices.map((price) => toPriceDto(price, picker)),
  }
}

export function toServiceDto(row: ServiceRow, locale: string): ServiceDto {
  const picker = createTranslationPicker(locale)
  const card = toServiceCardDto(row, picker)
  const category = { name: picker.pick(row.category.translations).name, slug: row.category.slug }
  return { ...card, category, fallback: picker.fellBack }
}

export function toServiceDetailDto(row: ServiceDetailRow, locale: string): ServiceDetailDto {
  const picker = createTranslationPicker(locale)
  const card = toServiceCardDto(row, picker)
  const category = { name: picker.pick(row.category.translations).name, slug: row.category.slug }
  // The detail select loads the description with the same translation rows.
  const text = picker.pick(row.translations)
  return { ...card, category, description: text.description, fallback: picker.fellBack }
}

export function toCategoryDto(row: CategoryRow, locale: string): CategoryDto {
  const picker = createTranslationPicker(locale)
  const text = picker.pick(row.translations)
  return {
    name: text.name,
    slug: row.slug,
    description: text.description,
    services: row.services.map((service) => toServiceCardDto(service, picker)),
    fallback: picker.fellBack,
  }
}
