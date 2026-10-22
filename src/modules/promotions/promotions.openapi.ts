import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  CACHE_NOTE,
  dataOf,
  describesDto,
  errorResponses,
  jsonResponse,
  nullableMedia,
} from '../../openapi/common.js'
import type { PromotionDto } from './promotions.mapper.js'

export const promotionSchema = describesDto<PromotionDto>()(
  z
    .strictObject({
      title: z.string(),
      slug: z.string(),
      description: z.string().nullable(),
      badgeText: z.string().nullable(),
      terms: z.string().nullable(),
      startsAt: z.iso.datetime().meta({ description: 'ISO 8601, UTC.' }),
      endsAt: z.iso.datetime(),
      image: nullableMedia,
    })
    .meta({ id: 'Promotion' }),
)

export const promotionsPaths: ZodOpenApiPathsObject = {
  '/promotions': {
    get: {
      operationId: 'listPromotions',
      tags: ['Promotions'],
      summary: 'Promotions running now',
      description: `Active promotions whose start and end window contains the current time. ${CACHE_NOTE}`,
      responses: {
        '200': jsonResponse('Running promotions', dataOf(z.array(promotionSchema))),
        ...errorResponses(429),
      },
    },
  },
}
