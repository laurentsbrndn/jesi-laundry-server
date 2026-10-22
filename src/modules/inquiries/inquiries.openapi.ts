import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { dataOf, describesDto, errorResponses, jsonResponse } from '../../openapi/common.js'
import type { InquiryCreatedDto } from './inquiries.mapper.js'
import { createCreateInquiryBody } from './inquiries.schema.js'

export const inquiryCreatedSchema = describesDto<InquiryCreatedDto>()(
  z.strictObject({ id: z.uuid() }).meta({ id: 'InquiryCreated' }),
)

export const inquiriesPaths: ZodOpenApiPathsObject = {
  '/inquiries': {
    post: {
      operationId: 'createInquiry',
      tags: ['Inquiries'],
      summary: 'Send a message or pickup request',
      description:
        'Public contact form. Protected by Cloudflare Turnstile (`turnstileToken`), a honeypot field ' +
        '(`website` must stay empty), and a limit of 5 requests per hour per visitor, counting rejected ' +
        'attempts. The phone number is normalized to E.164. `PICKUP_REQUEST` needs `pickupAddress`; ' +
        '`preferredPickupAt` must be between now and 60 days ahead. The response never echoes the data; ' +
        'the owner is notified by email.',
      requestBody: {
        content: { 'application/json': { schema: createCreateInquiryBody(() => new Date()) } },
      },
      responses: {
        '201': jsonResponse('The inquiry was stored', dataOf(inquiryCreatedSchema)),
        ...errorResponses(400, 413, 429),
      },
    },
  },
}
