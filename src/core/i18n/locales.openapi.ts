import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { CACHE_NOTE, dataOf, errorResponses, jsonResponse } from '../../openapi/common.js'

export const localesSchema = z
  .strictObject({
    default: z.string().meta({ description: 'The language every text must exist in.' }),
    supported: z.array(
      z.strictObject({
        code: z.string().meta({ description: 'Value of `?lang=`, for example "en".' }),
        name: z.string().meta({ description: 'The language name in that language.' }),
      }),
    ),
  })
  .meta({ id: 'Locales' })

export const localesPaths: ZodOpenApiPathsObject = {
  '/locales': {
    get: {
      operationId: 'listLocales',
      tags: ['Site'],
      summary: 'Supported languages and the default language',
      description:
        'Other public endpoints take `?lang=<code>`; a code that is not listed here answers 400. ' +
        `Not language dependent. ${CACHE_NOTE}`,
      responses: {
        '200': jsonResponse('The languages', dataOf(localesSchema)),
        ...errorResponses(429),
      },
    },
  },
}
