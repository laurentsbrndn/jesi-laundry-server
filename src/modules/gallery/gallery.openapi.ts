import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  CACHE_NOTE,
  describesDto,
  errorResponses,
  jsonResponse,
  mediaSchema,
  localizedPagedOf,
} from '../../openapi/common.js'
import { langQuery } from '../../core/i18n/schema.js'
import type { GalleryItemDto } from './gallery.mapper.js'
import { galleryQuery } from './gallery.schema.js'

export const galleryItemSchema = describesDto<GalleryItemDto>()(
  z
    .strictObject({
      id: z.uuid(),
      caption: z.string().nullable(),
      image: mediaSchema,
      fallback: z.boolean().meta({
        description:
          'True when a text is in the default language because the requested one is missing.',
      }),
    })
    .meta({ id: 'GalleryItem' }),
)

export const galleryPaths: ZodOpenApiPathsObject = {
  '/gallery': {
    get: {
      operationId: 'listGallery',
      tags: ['Gallery'],
      summary: 'Published gallery photos',
      description: CACHE_NOTE,
      requestParams: { query: galleryQuery.extend(langQuery.shape) },
      responses: {
        '200': jsonResponse('A page of gallery items', localizedPagedOf(galleryItemSchema)),
        ...errorResponses(400, 429),
      },
    },
  },
}
