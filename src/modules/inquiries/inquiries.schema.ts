import { z } from 'zod'
import { phoneSchema } from '../../core/utils/phone.js'
import { slugSchema } from '../../core/utils/slug.js'
import { multiLine, singleLine } from '../../core/utils/text.js'

const MAX_PICKUP_AHEAD_MS = 60 * 24 * 60 * 60 * 1000

export const INQUIRY_TYPES = ['GENERAL', 'PICKUP_REQUEST', 'PRICE_QUESTION', 'COMPLAINT'] as const

/**
 * Build the schema per request so "now" can be injected: `preferredPickupAt` must be between now and
 * 60 days ahead. Unknown keys are stripped, so server-controlled columns cannot be set by clients.
 */
export function createCreateInquiryBody(now: () => Date) {
  return z
    .object({
      type: z.enum(INQUIRY_TYPES).default('GENERAL'),
      name: singleLine(2, 100),
      phone: phoneSchema,
      email: z
        .email()
        .max(254)
        .transform((value) => value.toLowerCase())
        .optional(),
      message: multiLine(5, 2000),
      serviceSlug: slugSchema.optional(),
      outletSlug: slugSchema.optional(),
      pickupAddress: multiLine(1, 500).optional(),
      preferredPickupAt: z.iso
        .datetime({ offset: true })
        .transform((value) => new Date(value))
        .optional(),
      turnstileToken: z.string().max(2048).optional(),
      /** Honeypot: real visitors never see this field, so it must stay empty. */
      website: z.string().max(500).optional(),
    })
    .superRefine((value, ctx) => {
      if (value.type === 'PICKUP_REQUEST' && value.pickupAddress === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['pickupAddress'],
          message: 'Required for pickup requests',
        })
      }
      // Object-level checks also run when a field failed, so guard against the raw input.
      if (value.preferredPickupAt instanceof Date) {
        const current = now().getTime()
        const requested = value.preferredPickupAt.getTime()
        if (requested < current || requested > current + MAX_PICKUP_AHEAD_MS) {
          ctx.addIssue({
            code: 'custom',
            path: ['preferredPickupAt'],
            message: 'Must be between now and 60 days ahead',
          })
        }
      }
    })
}

export type CreateInquiryBody = z.output<ReturnType<typeof createCreateInquiryBody>>
