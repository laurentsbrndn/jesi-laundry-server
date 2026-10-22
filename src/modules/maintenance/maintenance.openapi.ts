import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { dataOf, describesDto, errorResponses, jsonResponse } from '../../openapi/common.js'
import type { CleanupResult } from './maintenance.service.js'

export const cleanupResultSchema = describesDto<CleanupResult>()(
  z
    .strictObject({
      expiredSessions: z.int().min(0),
      expiredRateLimits: z.int().min(0),
      spamInquiries: z.int().min(0),
      closedInquiries: z.int().min(0),
    })
    .meta({ id: 'CleanupResult' }),
)

export const maintenancePaths: ZodOpenApiPathsObject = {
  '/internal/cron/cleanup': {
    get: {
      operationId: 'runCleanup',
      tags: ['Internal'],
      summary: 'Daily cleanup (called by Vercel Cron)',
      description:
        'Deletes expired admin sessions and rate-limit counters, and personal data past retention: SPAM inquiries unchanged for ' +
        '30 days and CLOSED inquiries unchanged for 365 days (configurable). Other statuses are never ' +
        'deleted. Not for browsers: it is authenticated by the `CRON_SECRET` bearer token and answers ' +
        '401 when the token is wrong or no secret is configured. Safe to run again.',
      security: [{ cronSecret: [] }],
      responses: {
        '200': jsonResponse('What was deleted', dataOf(cleanupResultSchema)),
        ...errorResponses(401),
      },
    },
  },
}
