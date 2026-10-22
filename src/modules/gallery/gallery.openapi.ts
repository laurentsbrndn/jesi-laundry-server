import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  CACHE_NOTE,
  describesDto,
  errorResponses,
  jsonResponse,
  mediaSchema,
  pagedOf,
} from '../../openapi/common.js'
import type { GalleryItemDto } from './gallery.mapper.js'
import { galleryQuery } from './gallery.schema.js'

export const galleryItemSchema = describesDto<GalleryItemDto>()(
  z
    .strictObject({ id: z.uuid(), caption: z.string().nullable(), image: mediaSchema })
    .meta({ id: 'GalleryItem' }),
)

export const galleryPaths: ZodOpenApiPathsObject = {
  '/gallery': {
    get: {
      operationId: 'listGallery',
      tags: ['Gallery'],
      summary: 'Published gallery photos',
      description: CACHE_NOTE,
      requestParams: { query: galleryQuery },
      responses: {
        '200': jsonResponse('A page of gallery items', pagedOf(galleryItemSchema)),
        ...errorResponses(400, 429),
      },
    },
  },
}
