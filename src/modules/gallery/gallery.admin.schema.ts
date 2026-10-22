import { z } from 'zod'
import { nullableField } from '../../core/utils/nullable.js'
import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'
import { singleLine } from '../../core/utils/text.js'

export const idParams = z.object({ id: z.uuid() })

export const listGalleryQuery = paginationQuery.extend({
  isPublished: booleanFlag.optional(),
})

export const createGalleryItemBody = z.object({
  mediaId: z.uuid(),
  caption: nullableField(singleLine(1, 200)).optional(),
  isPublished: z.boolean().default(true),
})

/** The image (`mediaId`) is fixed: to swap it, delete the item and add a new one. */
export const updateGalleryItemBody = z
  .object({
    caption: nullableField(singleLine(1, 200)).optional(),
    isPublished: z.boolean().optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to change',
  })

export type ListGalleryQuery = z.output<typeof listGalleryQuery>
export type CreateGalleryItemBody = z.output<typeof createGalleryItemBody>
export type UpdateGalleryItemBody = z.output<typeof updateGalleryItemBody>
