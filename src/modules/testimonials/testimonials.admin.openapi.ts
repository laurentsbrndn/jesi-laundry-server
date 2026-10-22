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
import type { TestimonialAdminDto } from './testimonials.admin.mapper.js'
import {
  createTestimonialBody,
  idParams,
  listTestimonialsQuery,
  translationParams,
  updateTestimonialBody,
  updateTestimonialStatusBody,
} from './testimonials.admin.schema.js'

export const testimonialAdminSchema = describesDto<TestimonialAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      customerName: z.string(),
      rating: z.int().min(1).max(5),
      translations: translationsOf(
        z.strictObject({ customerLabel: z.string().nullable(), content: z.string() }),
      ),
      avatarId: z.uuid().nullable(),
      avatar: nullableMedia,
      serviceId: z.uuid().nullable(),
      service: z
        .strictObject({ id: z.uuid(), name: z.string(), slug: z.string(), isActive: z.boolean() })
        .nullable(),
      status: z
        .string()
        .meta({ description: 'PENDING, APPROVED, or REJECTED. Only APPROVED is public.' }),
      isFeatured: z.boolean(),
      sortOrder: z.int(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'TestimonialAdmin' }),
)

const STAFF = ['OWNER', 'EDITOR'] as const

export const testimonialsAdminPaths: ZodOpenApiPathsObject = {
  '/admin/testimonials': {
    get: {
      operationId: 'listTestimonialsAdmin',
      tags: ['Testimonials (admin)'],
      summary: 'List testimonials of every status',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { query: listTestimonialsQuery },
      responses: {
        '200': jsonResponse('A page of testimonials', pagedOf(testimonialAdminSchema)),
        ...adminErrors(400),
      },
    },
    post: {
      operationId: 'createTestimonial',
      tags: ['Testimonials (admin)'],
      summary: 'Add a testimonial',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'There is no public submission form, so a testimonial added here is APPROVED unless `status` ' +
          `says otherwise. The service and avatar must exist (400 on the field). ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: createTestimonialBody } } },
      responses: {
        '201': jsonResponse('The new testimonial', dataOf(testimonialAdminSchema)),
        ...adminErrors(400, 413),
      },
    },
  },
  '/admin/testimonials/reorder': {
    patch: {
      operationId: 'reorderTestimonials',
      tags: ['Testimonials (admin)'],
      summary: 'Change the display order of testimonials',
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
  '/admin/testimonials/{id}': {
    get: {
      operationId: 'getTestimonialAdmin',
      tags: ['Testimonials (admin)'],
      summary: 'One testimonial',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The testimonial', dataOf(testimonialAdminSchema)),
        ...adminErrors(400, 404),
      },
    },
    patch: {
      operationId: 'updateTestimonial',
      tags: ['Testimonials (admin)'],
      summary: 'Change the content of a testimonial',
      description: adminDescription(STAFF, {
        write: true,
        extra: `The status changes only through PATCH /admin/testimonials/{id}/status. ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updateTestimonialBody } } },
      responses: {
        '200': jsonResponse('The updated testimonial', dataOf(testimonialAdminSchema)),
        ...adminErrors(400, 404, 413),
      },
    },
    delete: {
      operationId: 'deleteTestimonial',
      tags: ['Testimonials (admin)'],
      summary: 'Delete a testimonial',
      description: adminDescription(STAFF, { write: true }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
  '/admin/testimonials/{id}/status': {
    patch: {
      operationId: 'updateTestimonialStatus',
      tags: ['Testimonials (admin)'],
      summary: 'Approve, reject, or put a testimonial back to pending',
      description: adminDescription(STAFF, {
        write: true,
        extra: 'Any status can move to any other. Setting the current status changes nothing.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updateTestimonialStatusBody } } },
      responses: {
        '200': jsonResponse('The testimonial', dataOf(testimonialAdminSchema)),
        ...adminErrors(400, 404, 413),
      },
    },
  },
  '/admin/testimonials/{id}/translations/{locale}': {
    delete: {
      operationId: 'deleteTestimonialTranslation',
      tags: ['Testimonials (admin)'],
      summary: 'Delete one language of a testimonial',
      description: adminDescription(STAFF, { write: true, extra: DELETE_TRANSLATION_NOTE }),
      security: SESSION_SECURITY,
      requestParams: { path: translationParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
}
