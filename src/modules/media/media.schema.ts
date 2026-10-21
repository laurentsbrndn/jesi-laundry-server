import { z } from 'zod'
import { paginationQuery } from '../../core/utils/pagination.js'
import { singleLine } from '../../core/utils/text.js'

export const MAX_PUBLIC_ID_LENGTH = 255
export const MAX_ALT_TEXT_LENGTH = 200

/** Alt text: one line, at most 200 characters; an empty string or null clears it. */
const altText = z
  .union([z.null(), singleLine(0, MAX_ALT_TEXT_LENGTH)])
  .transform((value) => (value === '' ? null : value))

export const mediaParams = z.object({ id: z.uuid() })

export const listMediaQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
})

/**
 * `publicId` must live inside our upload folder. Rejecting anything else before Cloudinary is
 * contacted guarantees the server never looks up or deletes assets that are not ours.
 */
export function createRegisterMediaBody(folder: string) {
  return z.object({
    publicId: z
      .string()
      .min(1)
      .max(MAX_PUBLIC_ID_LENGTH)
      .regex(/^[A-Za-z0-9_\-./]+$/, 'Contains characters that are not allowed')
      .refine((value) => value.startsWith(`${folder}/`), {
        error: `Must start with "${folder}/"`,
      })
      .refine((value) => !value.includes('..') && !value.includes('//') && !value.endsWith('/'), {
        error: 'Not a valid public id',
      }),
    altText: altText.optional(),
  })
}

export const updateMediaBody = z.object({ altText })

export type RegisterMediaBody = z.output<ReturnType<typeof createRegisterMediaBody>>
export type UpdateMediaBody = z.output<typeof updateMediaBody>
