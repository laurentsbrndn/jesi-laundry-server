import { z } from 'zod'
import { localeParams, translationsBody } from '../../core/i18n/schema.js'
import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'
import { multiLine, singleLine } from '../../core/utils/text.js'

export const idParams = z.object({ id: z.uuid() })

/** `DELETE /faqs/{id}/translations/{locale}`. */
export const translationParams = idParams.extend(localeParams.shape)

export const listFaqsQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  isPublished: booleanFlag.optional(),
})

const faqText = z.object({
  question: singleLine(5, 300),
  answer: multiLine(1, 5000),
})

export const createFaqBody = z.object({
  isPublished: z.boolean().default(true),
  translations: translationsBody(faqText, { requireDefault: true }),
})

export const updateFaqBody = z
  .object({
    isPublished: z.boolean().optional(),
    translations: translationsBody(faqText, { requireDefault: false }).optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to change',
  })

export type ListFaqsQuery = z.output<typeof listFaqsQuery>
export type CreateFaqBody = z.output<typeof createFaqBody>
export type UpdateFaqBody = z.output<typeof updateFaqBody>
