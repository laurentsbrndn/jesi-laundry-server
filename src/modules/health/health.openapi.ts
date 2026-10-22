import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { dataOf, describesDto, errorResponses, jsonResponse } from '../../openapi/common.js'
import type { HealthDto } from './health.schema.js'

export const healthSchema = describesDto<HealthDto>()(
  z
    .strictObject({
      status: z.enum(['ok', 'degraded']),
      db: z.enum(['up', 'down']),
    })
    .meta({ id: 'Health' }),
)

export const healthPaths: ZodOpenApiPathsObject = {
  '/health': {
    get: {
      operationId: 'getHealth',
      tags: ['Health'],
      summary: 'Liveness and database check',
      description:
        'Answers 200 even when the database is down: `status` is then `degraded` and `db` is `down`. ' +
        'Never cached and not rate limited.',
      responses: {
        '200': jsonResponse('The service is running', dataOf(healthSchema)),
        ...errorResponses(),
      },
    },
  },
}
