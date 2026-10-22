import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { reorderBody } from '../../core/utils/reorder.js'
import {
  DELETE_TRANSLATION_NOTE,
  NO_CONTENT,
  SESSION_SECURITY,
  adminDescription,
  adminErrors,
  dataOf,
  describesDto,
  jsonResponse,
  nullableMedia,
  pagedOf,
  TRANSLATIONS_NOTE,
  translationsOf,
} from '../../openapi/common.js'
import type { GalleryItemAdminDto } from './gallery.admin.mapper.js'
import {
  createGalleryItemBody,
  idParams,
  listGalleryQuery,
  translationParams,
  updateGalleryItemBody,
} from './gallery.admin.schema.js'

export const galleryItemAdminSchema = describesDto<GalleryItemAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      mediaId: z.uuid(),
      media: nullableMedia,
      translations: translationsOf(z.strictObject({ caption: z.string().nullable() })),
      isPublished: z.boolean(),
      sortOrder: z.int(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'GalleryItemAdmin' }),
)

const STAFF = ['OWNER', 'EDITOR'] as const

export const galleryAdminPaths: ZodOpenApiPathsObject = {
  '/admin/gallery': {
    get: {
      operationId: 'listGalleryAdmin',
      tags: ['Gallery (admin)'],
      summary: 'List gallery items, published or not',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { query: listGalleryQuery },
      responses: {
        '200': jsonResponse('A page of gallery items', pagedOf(galleryItemAdminSchema)),
        ...adminErrors(400),
      },
    },
    post: {
      operationId: 'createGalleryItem',
      tags: ['Gallery (admin)'],
      summary: 'Put an uploaded image in the gallery',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'The image must be registered media (400 on `mediaId` otherwise) and can be in the gallery only ' +
          'once (409). Captions go in `translations` (optional on create: without it the item gets an ' +
          `empty caption in the default language). ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: createGalleryItemBody } } },
      responses: {
        '201': jsonResponse('The new gallery item', dataOf(galleryItemAdminSchema)),
        ...adminErrors(400, 409, 413),
      },
    },
  },
  '/admin/gallery/reorder': {
    patch: {
      operationId: 'reorderGallery',
      tags: ['Gallery (admin)'],
      summary: 'Change the display order of gallery items',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'Send the ids in their new order (1 to 100 unique ids that all exist); they are numbered 1…n in ' +
          'one step. An unknown id is a 400 and nothing changes.',
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: reorderBody } } },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 413) },
    },
  },
  '/admin/gallery/{id}': {
    get: {
      operationId: 'getGalleryItemAdmin',
      tags: ['Gallery (admin)'],
      summary: 'One gallery item',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The gallery item', dataOf(galleryItemAdminSchema)),
        ...adminErrors(400, 404),
      },
    },
    patch: {
      operationId: 'updateGalleryItem',
      tags: ['Gallery (admin)'],
      summary: 'Change the caption or publication of an item',
      description: adminDescription(STAFF, {
        write: true,
        extra: `The image cannot be swapped: delete the item and add a new one. ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updateGalleryItemBody } } },
      responses: {
        '200': jsonResponse('The updated gallery item', dataOf(galleryItemAdminSchema)),
        ...adminErrors(400, 404, 413),
      },
    },
    delete: {
      operationId: 'deleteGalleryItem',
      tags: ['Gallery (admin)'],
      summary: 'Remove an item from the gallery',
      description: adminDescription(STAFF, {
        write: true,
        extra: 'Only the gallery row is removed; the image stays in the media library.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
  '/admin/gallery/{id}/translations/{locale}': {
    delete: {
      operationId: 'deleteGalleryItemTranslation',
      tags: ['Gallery (admin)'],
      summary: 'Delete one language of a gallery item',
      description: adminDescription(STAFF, { write: true, extra: DELETE_TRANSLATION_NOTE }),
      security: SESSION_SECURITY,
      requestParams: { path: translationParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
}
