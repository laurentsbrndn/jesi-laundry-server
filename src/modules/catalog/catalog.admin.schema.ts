import { z } from 'zod'
import { rupiahSchema } from '../../core/utils/money.js'
import { nullableField } from '../../core/utils/nullable.js'
import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'
import { reorderBody } from '../../core/utils/reorder.js'
import { MAX_SLUG_LENGTH, slugSchema } from '../../core/utils/slug.js'
import { multiLine, singleLine } from '../../core/utils/text.js'

export const PRICE_UNITS = ['KG', 'ITEM', 'PAIR', 'SQUARE_METER', 'SET'] as const

export const idParams = z.object({ id: z.uuid() })

const slug = slugSchema.max(MAX_SLUG_LENGTH)
const atLeastOneField = (body: object) => Object.values(body).some((value) => value !== undefined)
const atLeastOneFieldRule = { error: 'Provide at least one field to change' }

// Categories

export const listCategoriesQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  isActive: booleanFlag.optional(),
})

export const createCategoryBody = z.object({
  name: singleLine(2, 100),
  slug: slug.optional(),
  description: nullableField(singleLine(1, 500)).optional(),
  isActive: z.boolean().default(true),
})

export const updateCategoryBody = z
  .object({
    name: singleLine(2, 100).optional(),
    slug: slug.optional(),
    description: nullableField(singleLine(1, 500)).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(atLeastOneField, atLeastOneFieldRule)

// Services

export const listServicesQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  categoryId: z.uuid().optional(),
  isActive: booleanFlag.optional(),
  isFeatured: booleanFlag.optional(),
})

export const createServiceBody = z.object({
  categoryId: z.uuid(),
  name: singleLine(2, 100),
  slug: slug.optional(),
  summary: singleLine(1, 200),
  description: nullableField(multiLine(1, 5000)).optional(),
  imageId: nullableField(z.uuid()).optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
})

export const updateServiceBody = z
  .object({
    categoryId: z.uuid().optional(),
    name: singleLine(2, 100).optional(),
    slug: slug.optional(),
    summary: singleLine(1, 200).optional(),
    description: nullableField(multiLine(1, 5000)).optional(),
    imageId: nullableField(z.uuid()).optional(),
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(atLeastOneField, atLeastOneFieldRule)

/** Services are ordered inside one category, so the category comes with the ids. */
export const reorderServicesBody = reorderBody.extend({ categoryId: z.uuid() })

// Prices

const priceFields = {
  label: singleLine(2, 100),
  unit: z.enum(PRICE_UNITS),
  /** Integer Rupiah; 0 means free. */
  price: rupiahSchema,
  isStartingPrice: z.boolean(),
  minQuantity: nullableField(z.number().gt(0).max(10_000)),
  turnaroundHours: nullableField(z.number().int().min(1).max(8760)),
  note: nullableField(singleLine(1, 200)),
  isActive: z.boolean(),
}

export const createPriceBody = z.object({
  label: priceFields.label,
  unit: priceFields.unit,
  price: priceFields.price,
  isStartingPrice: priceFields.isStartingPrice.default(false),
  minQuantity: priceFields.minQuantity.optional(),
  turnaroundHours: priceFields.turnaroundHours.optional(),
  note: priceFields.note.optional(),
  isActive: priceFields.isActive.default(true),
})

export const updatePriceBody = z
  .object({
    label: priceFields.label.optional(),
    unit: priceFields.unit.optional(),
    price: priceFields.price.optional(),
    isStartingPrice: priceFields.isStartingPrice.optional(),
    minQuantity: priceFields.minQuantity.optional(),
    turnaroundHours: priceFields.turnaroundHours.optional(),
    note: priceFields.note.optional(),
    isActive: priceFields.isActive.optional(),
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
