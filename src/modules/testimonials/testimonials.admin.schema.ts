import { z } from 'zod'
import { nullableField } from '../../core/utils/nullable.js'
import { paginationQuery } from '../../core/utils/pagination.js'
import { booleanFlag } from '../../core/utils/query.js'
import { multiLine, singleLine } from '../../core/utils/text.js'

export const TESTIMONIAL_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const
const status = z.enum(TESTIMONIAL_STATUSES)

export const idParams = z.object({ id: z.uuid() })

export const listTestimonialsQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  status: status.optional(),
  isFeatured: booleanFlag.optional(),
  serviceId: z.uuid().optional(),
})

const fields = {
  customerName: singleLine(2, 100),
  customerLabel: nullableField(singleLine(1, 100)),
  rating: z.number().int().min(1).max(5),
  content: multiLine(1, 1000),
  avatarId: nullableField(z.uuid()),
  serviceId: nullableField(z.uuid()),
  isFeatured: z.boolean(),
}

/** An admin-added testimonial is APPROVED unless said otherwise; there is no public submission. */
export const createTestimonialBody = z.object({
  customerName: fields.customerName,
  customerLabel: fields.customerLabel.optional(),
  rating: fields.rating,
  content: fields.content,
  avatarId: fields.avatarId.optional(),
  serviceId: fields.serviceId.optional(),
  isFeatured: fields.isFeatured.default(false),
  status: status.default('APPROVED'),
})

/** `status` is deliberately absent: it changes through PATCH /testimonials/:id/status. */
export const updateTestimonialBody = z
  .object({
    customerName: fields.customerName.optional(),
    customerLabel: fields.customerLabel.optional(),
    rating: fields.rating.optional(),
    content: fields.content.optional(),
    avatarId: fields.avatarId.optional(),
    serviceId: fields.serviceId.optional(),
    isFeatured: fields.isFeatured.optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to change',
  })

export const updateTestimonialStatusBody = z.object({ status })

export type ListTestimonialsQuery = z.output<typeof listTestimonialsQuery>
export type CreateTestimonialBody = z.output<typeof createTestimonialBody>
export type UpdateTestimonialBody = z.output<typeof updateTestimonialBody>
