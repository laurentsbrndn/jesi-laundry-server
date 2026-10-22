import { z } from 'zod'
import { localeParams, translationsBody } from '../../core/i18n/schema.js'
import { rupiahSchema } from '../../core/utils/money.js'
import { nullableField } from '../../core/utils/nullable.js'
import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'
import { reorderBody } from '../../core/utils/reorder.js'
import { MAX_SLUG_LENGTH, slugSchema } from '../../core/utils/slug.js'
import { multiLine, singleLine } from '../../core/utils/text.js'

export const PRICE_UNITS = ['KG', 'ITEM', 'PAIR', 'SQUARE_METER', 'SET'] as const

export const idParams = z.object({ id: z.uuid() })

/** `DELETE …/{id}/translations/{locale}`. */
export const translationParams = idParams.extend(localeParams.shape)

const slug = slugSchema.max(MAX_SLUG_LENGTH)
const atLeastOneField = (body: object) => Object.values(body).some((value) => value !== undefined)
const atLeastOneFieldRule = { error: 'Provide at least one field to change' }

// Categories

export const listCategoriesQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  isActive: booleanFlag.optional(),
})

const categoryText = z.object({
  name: singleLine(2, 100),
  description: nullableField(singleLine(1, 500)).optional(),
})

export const createCategoryBody = z.object({
  slug: slug.optional(),
  isActive: z.boolean().default(true),
  translations: translationsBody(categoryText, { requireDefault: true }),
})

export const updateCategoryBody = z
  .object({
    slug: slug.optional(),
    isActive: z.boolean().optional(),
    translations: translationsBody(categoryText, { requireDefault: false }).optional(),
  })
  .refine(atLeastOneField, atLeastOneFieldRule)

// Services

export const listServicesQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  categoryId: z.uuid().optional(),
  isActive: booleanFlag.optional(),
  isFeatured: booleanFlag.optional(),
})

const serviceText = z.object({
  name: singleLine(2, 100),
  summary: singleLine(1, 200),
  description: nullableField(multiLine(1, 5000)).optional(),
})

export const createServiceBody = z.object({
  categoryId: z.uuid(),
  slug: slug.optional(),
  imageId: nullableField(z.uuid()).optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  translations: translationsBody(serviceText, { requireDefault: true }),
})

export const updateServiceBody = z
  .object({
    categoryId: z.uuid().optional(),
    slug: slug.optional(),
    imageId: nullableField(z.uuid()).optional(),
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
    translations: translationsBody(serviceText, { requireDefault: false }).optional(),
  })
  .refine(atLeastOneField, atLeastOneFieldRule)

/** Services are ordered inside one category, so the category comes with the ids. */
export const reorderServicesBody = reorderBody.extend({ categoryId: z.uuid() })

// Prices

const priceText = z.object({
  label: singleLine(2, 100),
  note: nullableField(singleLine(1, 200)).optional(),
})

const priceFields = {
  unit: z.enum(PRICE_UNITS),
  /** Integer Rupiah; 0 means free. */
  price: rupiahSchema,
  isStartingPrice: z.boolean(),
  minQuantity: nullableField(z.number().gt(0).max(10_000)),
  turnaroundHours: nullableField(z.number().int().min(1).max(8760)),
  isActive: z.boolean(),
}

export const createPriceBody = z.object({
  unit: priceFields.unit,
  price: priceFields.price,
  isStartingPrice: priceFields.isStartingPrice.default(false),
  minQuantity: priceFields.minQuantity.optional(),
  turnaroundHours: priceFields.turnaroundHours.optional(),
  isActive: priceFields.isActive.default(true),
  translations: translationsBody(priceText, { requireDefault: true }),
})

export const updatePriceBody = z
  .object({
    unit: priceFields.unit.optional(),
    price: priceFields.price.optional(),
    isStartingPrice: priceFields.isStartingPrice.optional(),
    minQuantity: priceFields.minQuantity.optional(),
    turnaroundHours: priceFields.turnaroundHours.optional(),
    isActive: priceFields.isActive.optional(),
    translations: translationsBody(priceText, { requireDefault: false }).optional(),
  })
  .refine(atLeastOneField, atLeastOneFieldRule)

export type ListCategoriesQuery = z.output<typeof listCategoriesQuery>
export type CreateCategoryBody = z.output<typeof createCategoryBody>
export type UpdateCategoryBody = z.output<typeof updateCategoryBody>
export type ListServicesQuery = z.output<typeof listServicesQuery>
export type CreateServiceBody = z.output<typeof createServiceBody>
export type UpdateServiceBody = z.output<typeof updateServiceBody>
export type ReorderServicesBody = z.output<typeof reorderServicesBody>
export type CreatePriceBody = z.output<typeof createPriceBody>
export type UpdatePriceBody = z.output<typeof updatePriceBody>
