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
  pagedOf,
  TRANSLATIONS_NOTE,
  translationsOf,
} from '../../openapi/common.js'
import type { FaqAdminDto } from './faqs.admin.mapper.js'
import {
  createFaqBody,
  idParams,
  listFaqsQuery,
  translationParams,
  updateFaqBody,
} from './faqs.admin.schema.js'

export const faqAdminSchema = describesDto<FaqAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      translations: translationsOf(z.strictObject({ question: z.string(), answer: z.string() })),
      isPublished: z.boolean(),
      sortOrder: z.int(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'FaqAdmin' }),
)

const STAFF = ['OWNER', 'EDITOR'] as const

export const faqsAdminPaths: ZodOpenApiPathsObject = {
  '/admin/faqs': {
    get: {
      operationId: 'listFaqsAdmin',
      tags: ['FAQs (admin)'],
      summary: 'List FAQs, published or not',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { query: listFaqsQuery },
      responses: {
        '200': jsonResponse('A page of FAQs', pagedOf(faqAdminSchema)),
        ...adminErrors(400),
      },
    },
    post: {
      operationId: 'createFaq',
      tags: ['FAQs (admin)'],
      summary: 'Add a FAQ',
      description: adminDescription(STAFF, { write: true, extra: TRANSLATIONS_NOTE }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: createFaqBody } } },
      responses: {
        '201': jsonResponse('The new FAQ', dataOf(faqAdminSchema)),
        ...adminErrors(400, 413),
      },
    },
  },
  '/admin/faqs/reorder': {
    patch: {
      operationId: 'reorderFaqs',
      tags: ['FAQs (admin)'],
      summary: 'Change the display order of FAQs',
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
  '/admin/faqs/{id}': {
    get: {
      operationId: 'getFaqAdmin',
      tags: ['FAQs (admin)'],
      summary: 'One FAQ',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The FAQ', dataOf(faqAdminSchema)),
        ...adminErrors(400, 404),
      },
    },
    patch: {
      operationId: 'updateFaq',
      tags: ['FAQs (admin)'],
      summary: 'Change a FAQ',
      description: adminDescription(STAFF, { write: true, extra: TRANSLATIONS_NOTE }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updateFaqBody } } },
      responses: {
        '200': jsonResponse('The updated FAQ', dataOf(faqAdminSchema)),
        ...adminErrors(400, 404, 413),
      },
    },
    delete: {
      operationId: 'deleteFaq',
      tags: ['FAQs (admin)'],
      summary: 'Delete a FAQ',
      description: adminDescription(STAFF, { write: true }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
  '/admin/faqs/{id}/translations/{locale}': {
    delete: {
      operationId: 'deleteFaqTranslation',
      tags: ['FAQs (admin)'],
      summary: 'Delete one language of a FAQ',
      description: adminDescription(STAFF, { write: true, extra: DELETE_TRANSLATION_NOTE }),
      security: SESSION_SECURITY,
      requestParams: { path: translationParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
}
