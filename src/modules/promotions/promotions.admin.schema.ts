import { z } from 'zod'
import { localeParams, translationsBody } from '../../core/i18n/schema.js'
import { nullableField } from '../../core/utils/nullable.js'
import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'
import { MAX_SLUG_LENGTH, slugSchema } from '../../core/utils/slug.js'
import { multiLine, singleLine } from '../../core/utils/text.js'
import { isoDateTimeSchema } from '../../core/utils/time.js'

export const PROMOTION_STATES = ['running', 'scheduled', 'ended', 'inactive'] as const

export const idParams = z.object({ id: z.uuid() })

/** `DELETE /promotions/{id}/translations/{locale}`. */
export const translationParams = idParams.extend(localeParams.shape)

export const listPromotionsQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  isActive: booleanFlag.optional(),
  state: z.enum(PROMOTION_STATES).optional(),
})

const slug = slugSchema.max(MAX_SLUG_LENGTH)

const promotionText = z.object({
  title: singleLine(3, 120),
  description: nullableField(multiLine(1, 5000)).optional(),
  badgeText: nullableField(singleLine(1, 40)).optional(),
  terms: nullableField(multiLine(1, 5000)).optional(),
})

const fields = {
  imageId: nullableField(z.uuid()),
  isActive: z.boolean(),
}

export const createPromotionBody = z
  .object({
    slug: slug.optional(),
    imageId: fields.imageId.optional(),
    startsAt: isoDateTimeSchema,
    endsAt: isoDateTimeSchema,
    isActive: fields.isActive.default(true),
    translations: translationsBody(promotionText, { requireDefault: true }),
  })
  .refine((body) => body.endsAt > body.startsAt, {
    error: 'The end must be after the start',
    path: ['endsAt'],
  })

/** The start/end order is checked in the service because a PATCH may send only one of them. */
export const updatePromotionBody = z
  .object({
    slug: slug.optional(),
    imageId: fields.imageId.optional(),
    startsAt: isoDateTimeSchema.optional(),
    endsAt: isoDateTimeSchema.optional(),
    isActive: fields.isActive.optional(),
    translations: translationsBody(promotionText, { requireDefault: false }).optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to change',
  })

export type ListPromotionsQuery = z.output<typeof listPromotionsQuery>
export type CreatePromotionBody = z.output<typeof createPromotionBody>
export type UpdatePromotionBody = z.output<typeof updatePromotionBody>
