import { z } from 'zod'
import { nullableField } from '../../core/utils/nullable.js'
import { paginationQuery } from '../../core/utils/pagination.js'
import { singleLine } from '../../core/utils/text.js'
import { isoDateTimeSchema } from '../../core/utils/time.js'

export const INQUIRY_STATUSES = ['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED', 'SPAM'] as const
export const INQUIRY_TYPES = ['GENERAL', 'PICKUP_REQUEST', 'PRICE_QUESTION', 'COMPLAINT'] as const

export const idParams = z.object({ id: z.uuid() })

/**
 * A list bound: a full ISO date-time with an offset, or a plain date read as a day in the business
 * timezone (Asia/Jakarta, UTC+7). A plain `to` date includes that whole day.
 */
const dayBound = (edge: 'start' | 'end') =>
  z.union([
    isoDateTimeSchema,
    z.iso
      .date()
      .transform((date) =>
        edge === 'start'
          ? new Date(`${date}T00:00:00.000+07:00`)
          : new Date(`${date}T23:59:59.999+07:00`),
      ),
  ])

export const listInquiriesQuery = paginationQuery
  .extend({
    status: z.enum(INQUIRY_STATUSES).optional(),
    type: z.enum(INQUIRY_TYPES).optional(),
    serviceId: z.uuid().optional(),
    outletId: z.uuid().optional(),
    from: dayBound('start').optional(),
    to: dayBound('end').optional(),
    q: z.string().trim().min(1).max(100).optional(),
  })
  .refine((query) => query.from === undefined || query.to === undefined || query.from <= query.to, {
    error: '"from" must not be after "to"',
    path: ['from'],
  })

/** Only the handling fields can change; everything the visitor wrote stays as submitted. */
export const updateInquiryBody = z
  .object({
    status: z.enum(INQUIRY_STATUSES).optional(),
    adminNote: nullableField(singleLine(1, 1000)).optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to change',
  })

export type ListInquiriesQuery = z.output<typeof listInquiriesQuery>
export type UpdateInquiryBody = z.output<typeof updateInquiryBody>
