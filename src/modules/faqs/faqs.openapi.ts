import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  CACHE_NOTE,
  localizedDataOf,
  describesDto,
  errorResponses,
  jsonResponse,
} from '../../openapi/common.js'
import { langQuery } from '../../core/i18n/schema.js'
import type { FaqDto } from './faqs.mapper.js'

export const faqSchema = describesDto<FaqDto>()(
  z
    .strictObject({
      id: z.uuid(),
      question: z.string(),
      answer: z.string().meta({ description: 'Plain text; line breaks are kept.' }),
      fallback: z.boolean().meta({
        description:
          'True when a text is in the default language because the requested one is missing.',
      }),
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
      requestParams: { query: langQuery },
      responses: {
        '200': jsonResponse('Published FAQs', localizedDataOf(z.array(faqSchema))),
        ...errorResponses(429),
      },
    },
  },
}
