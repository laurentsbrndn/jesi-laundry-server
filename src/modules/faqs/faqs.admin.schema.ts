import { z } from 'zod'
import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'
import { multiLine, singleLine } from '../../core/utils/text.js'

export const idParams = z.object({ id: z.uuid() })

export const listFaqsQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  isPublished: booleanFlag.optional(),
})

export const createFaqBody = z.object({
  question: singleLine(5, 300),
  answer: multiLine(1, 5000),
  isPublished: z.boolean().default(true),
})

export const updateFaqBody = z
  .object({
    question: singleLine(5, 300).optional(),
    answer: multiLine(1, 5000).optional(),
    isPublished: z.boolean().optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to change',
  })

export type ListFaqsQuery = z.output<typeof listFaqsQuery>
export type CreateFaqBody = z.output<typeof createFaqBody>
export type UpdateFaqBody = z.output<typeof updateFaqBody>
