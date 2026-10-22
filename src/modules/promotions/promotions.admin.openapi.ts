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
  dataWithWarnings,
  describesDto,
  jsonResponse,
  nullableMedia,
  pagedOf,
  TRANSLATIONS_NOTE,
  translationsOf,
} from '../../openapi/common.js'
import type { PromotionAdminDto } from './promotions.admin.mapper.js'
import {
  createPromotionBody,
  idParams,
  listPromotionsQuery,
  translationParams,
  updatePromotionBody,
} from './promotions.admin.schema.js'

export const promotionAdminSchema = describesDto<PromotionAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      slug: z.string(),
      translations: translationsOf(
        z.strictObject({
          title: z.string(),
          description: z.string().nullable(),
          badgeText: z.string().nullable(),
          terms: z.string().nullable(),
        }),
      ),
      imageId: z.uuid().nullable(),
      image: nullableMedia,
      startsAt: z.iso.datetime().meta({ description: 'ISO 8601, UTC.' }),
      endsAt: z.iso.datetime(),
      isActive: z.boolean(),
      state: z
        .enum(['running', 'scheduled', 'ended', 'inactive'])
        .meta({ description: 'What visitors get right now: only `running` is public.' }),
      sortOrder: z.int(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'PromotionAdmin' }),
)

const STAFF = ['OWNER', 'EDITOR'] as const
const ENDED_WARNING =
  'A promotion that has already ended is saved, and `meta.warnings` says visitors will not see it.'

export const promotionsAdminPaths: ZodOpenApiPathsObject = {
  '/admin/promotions': {
    get: {
      operationId: 'listPromotionsAdmin',
      tags: ['Promotions (admin)'],
      summary: 'List promotions of every state',
      description: adminDescription(STAFF, {
        write: false,
        extra: '`state` uses the same windows as the public API.',
      }),
      security: SESSION_SECURITY,
      requestParams: { query: listPromotionsQuery },
      responses: {
        '200': jsonResponse('A page of promotions', pagedOf(promotionAdminSchema)),
        ...adminErrors(400),
      },
    },
    post: {
      operationId: 'createPromotion',
      tags: ['Promotions (admin)'],
      summary: 'Create a promotion',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          '`startsAt` and `endsAt` are ISO 8601 with `Z` or an offset (a date alone is rejected) and `endsAt` ' +
          'must be after `startsAt`. The slug is generated from the default-language title and made unique; a supplied slug ' +
          `that is taken is 409. ${ENDED_WARNING} ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: createPromotionBody } } },
      responses: {
        '201': jsonResponse('The new promotion', dataWithWarnings(promotionAdminSchema)),
        ...adminErrors(400, 409, 413),
      },
    },
  },
  '/admin/promotions/reorder': {
    patch: {
      operationId: 'reorderPromotions',
      tags: ['Promotions (admin)'],
      summary: 'Change the display order of promotions',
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
  '/admin/promotions/{id}': {
    get: {
      operationId: 'getPromotionAdmin',
      tags: ['Promotions (admin)'],
      summary: 'One promotion',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The promotion', dataOf(promotionAdminSchema)),
        ...adminErrors(400, 404),
      },
    },
    patch: {
      operationId: 'updatePromotion',
      tags: ['Promotions (admin)'],
      summary: 'Change a promotion',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'When only one date is sent, it is checked against the stored other one (400 on `endsAt`). ' +
          `${ENDED_WARNING} ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updatePromotionBody } } },
      responses: {
        '200': jsonResponse('The updated promotion', dataWithWarnings(promotionAdminSchema)),
        ...adminErrors(400, 404, 409, 413),
      },
    },
    delete: {
      operationId: 'deletePromotion',
      tags: ['Promotions (admin)'],
      summary: 'Delete a promotion',
      description: adminDescription(STAFF, { write: true }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
  '/admin/promotions/{id}/translations/{locale}': {
    delete: {
      operationId: 'deletePromotionTranslation',
      tags: ['Promotions (admin)'],
      summary: 'Delete one language of a promotion',
      description: adminDescription(STAFF, { write: true, extra: DELETE_TRANSLATION_NOTE }),
      security: SESSION_SECURITY,
      requestParams: { path: translationParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
}
