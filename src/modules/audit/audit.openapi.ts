import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  SESSION_SECURITY,
  adminDescription,
  adminErrors,
  describesDto,
  jsonResponse,
  pagedOf,
} from '../../openapi/common.js'
import type { AuditLogDto } from './audit.mapper.js'
import { auditLogsQuery } from './audit.schema.js'

export const auditLogSchema = describesDto<AuditLogDto>()(
  z
    .strictObject({
      id: z.uuid(),
      action: z.string().meta({ description: 'CREATE, UPDATE, DELETE, LOGIN, or LOGOUT.' }),
      entityType: z.string(),
      entityId: z.string().nullable(),
      metadata: z.unknown().meta({
        description: 'Field names and ids only, never values such as passwords or messages.',
      }),
      createdAt: z.iso.datetime(),
      adminUser: z
        .strictObject({ id: z.uuid(), name: z.string(), email: z.email() })
        .nullable()
        .meta({ description: 'Null for actions without an author, such as the cleanup cron.' }),
    })
    .meta({ id: 'AuditLog' }),
)

export const auditPaths: ZodOpenApiPathsObject = {
  '/admin/audit-logs': {
    get: {
      operationId: 'listAuditLogs',
      tags: ['Audit log'],
      summary: 'Who changed what',
      description: adminDescription(['OWNER'], {
        write: false,
        extra: 'Newest first. The hashed IP is never returned. Rows are not deleted automatically.',
      }),
      security: SESSION_SECURITY,
      requestParams: { query: auditLogsQuery },
      responses: {
        '200': jsonResponse('A page of audit rows', pagedOf(auditLogSchema)),
        ...adminErrors(400),
      },
    },
  },
}
