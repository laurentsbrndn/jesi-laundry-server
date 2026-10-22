import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  CACHE_NOTE,
  describesDto,
  errorResponses,
  jsonResponse,
  nullableMedia,
  pagedOf,
} from '../../openapi/common.js'
import type { TestimonialDto } from './testimonials.mapper.js'
import { testimonialsQuery } from './testimonials.schema.js'

export const testimonialSchema = describesDto<TestimonialDto>()(
  z
    .strictObject({
      id: z.uuid(),
      customerName: z.string(),
      customerLabel: z.string().nullable(),
      rating: z.int().min(1).max(5),
      content: z.string(),
      avatar: nullableMedia,
      service: z
        .strictObject({ name: z.string(), slug: z.string() })
        .nullable()
        .meta({ description: 'The reviewed service, only while that service is public.' }),
    })
    .meta({ id: 'Testimonial' }),
)

export const testimonialsPaths: ZodOpenApiPathsObject = {
  '/testimonials': {
    get: {
      operationId: 'listTestimonials',
      tags: ['Testimonials'],
      summary: 'Approved testimonials',
      description: `Only APPROVED testimonials are public. ${CACHE_NOTE}`,
      requestParams: { query: testimonialsQuery },
      responses: {
        '200': jsonResponse('A page of testimonials', pagedOf(testimonialSchema)),
        ...errorResponses(400, 429),
      },
    },
  },
}
