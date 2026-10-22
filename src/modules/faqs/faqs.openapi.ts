import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  CACHE_NOTE,
  dataOf,
  describesDto,
  errorResponses,
  jsonResponse,
} from '../../openapi/common.js'
import type { FaqDto } from './faqs.mapper.js'

export const faqSchema = describesDto<FaqDto>()(
  z
    .strictObject({
      id: z.uuid(),
      question: z.string(),
      answer: z.string().meta({ description: 'Plain text; line breaks are kept.' }),
    })
    .meta({ id: 'Faq' }),
)

export const faqsPaths: ZodOpenApiPathsObject = {
  '/faqs': {
    get: {
      operationId: 'listFaqs',
      tags: ['FAQs'],
      summary: 'Published FAQs',
      description: `In display order, at most 100. ${CACHE_NOTE}`,
      responses: {
        '200': jsonResponse('Published FAQs', dataOf(z.array(faqSchema))),
        ...errorResponses(429),
      },
    },
  },
}
