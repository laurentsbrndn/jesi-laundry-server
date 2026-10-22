import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  NO_CONTENT,
  SESSION_SECURITY,
  adminDescription,
  adminErrors,
  dataOf,
  describesDto,
  jsonResponse,
  pagedOf,
} from '../../openapi/common.js'
import type { InquiryAdminDto } from './inquiries.admin.mapper.js'
import { idParams, listInquiriesQuery, updateInquiryBody } from './inquiries.admin.schema.js'

const reference = z.strictObject({ id: z.uuid(), name: z.string(), slug: z.string() })

export const inquiryAdminSchema = describesDto<InquiryAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      type: z
        .string()
        .meta({ description: 'GENERAL, PICKUP_REQUEST, PRICE_QUESTION, or COMPLAINT.' }),
      status: z.string().meta({ description: 'NEW, CONTACTED, CONVERTED, CLOSED, or SPAM.' }),
      name: z.string(),
      phone: z.string().meta({ description: 'E.164, for example +6281234567890.' }),
      email: z.string().nullable(),
      message: z.string(),
      pickupAddress: z.string().nullable(),
      preferredPickupAt: z.iso.datetime().nullable(),
      service: reference.nullable(),
      outlet: reference.nullable(),
      adminNote: z.string().nullable(),
      handledBy: z
        .strictObject({ id: z.uuid(), name: z.string() })
        .nullable()
        .meta({ description: 'The admin who last changed the status or the note.' }),
      notifiedAt: z.iso
        .datetime()
        .nullable()
        .meta({ description: 'When the owner email was sent.' }),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'InquiryAdmin' }),
)

const STAFF = ['OWNER', 'EDITOR'] as const
const PERSONAL_DATA = 'Contains personal data. The hashed IP and the user agent are never returned.'

export const inquiriesAdminPaths: ZodOpenApiPathsObject = {
  '/admin/inquiries': {
    get: {
      operationId: 'listInquiries',
      tags: ['Inquiries (admin)'],
      summary: 'List messages and pickup requests',
      description: adminDescription(STAFF, {
        write: false,
        extra:
          `Newest first. ${PERSONAL_DATA} \`from\` and \`to\` take an ISO date-time with an offset or a ` +
          'plain date, read as a day in Asia/Jakarta (a plain `to` covers the whole day). `q` searches name, ' +
          'email, message, and phone; a phone number may be typed as 0812…, +62812…, or in part.',
      }),
      security: SESSION_SECURITY,
      requestParams: { query: listInquiriesQuery },
      responses: {
        '200': jsonResponse('A page of inquiries', pagedOf(inquiryAdminSchema)),
        ...adminErrors(400),
      },
    },
  },
  '/admin/inquiries/{id}': {
    get: {
      operationId: 'getInquiry',
      tags: ['Inquiries (admin)'],
      summary: 'One inquiry',
      description: adminDescription(STAFF, {
        write: false,
        extra: `Reading changes nothing. ${PERSONAL_DATA}`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The inquiry', dataOf(inquiryAdminSchema)),
        ...adminErrors(400, 404),
      },
    },
    patch: {
      operationId: 'updateInquiry',
      tags: ['Inquiries (admin)'],
      summary: 'Set the status or the admin note',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'Only `status` and `adminNote` can change; any status can move to any other. The admin who ' +
          'changes something becomes `handledBy`; a request that changes nothing writes nothing.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updateInquiryBody } } },
      responses: {
        '200': jsonResponse('The inquiry', dataOf(inquiryAdminSchema)),
        ...adminErrors(400, 404, 413),
      },
    },
    delete: {
      operationId: 'deleteInquiry',
      tags: ['Inquiries (admin)'],
      summary: 'Delete an inquiry for good',
      description: adminDescription(['OWNER'], {
        write: true,
        extra:
          'For personal-data erasure requests. The audit row keeps only the status, never the name, ' +
          'phone, email, or message.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
}
