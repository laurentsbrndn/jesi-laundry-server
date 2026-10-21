import { z } from 'zod'
import { phoneSchema } from '../../core/utils/phone.js'
import { slugSchema } from '../../core/utils/slug.js'

const MAX_PICKUP_AHEAD_MS = 60 * 24 * 60 * 60 * 1000

/** Drops control characters; line breaks and tabs survive only when `keepLineBreaks` is set. */
function removeControlChars(value: string, keepLineBreaks: boolean): string {
  let result = ''
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0
    const isControl = code < 32 || code === 127
    if (!isControl || (keepLineBreaks && (code === 10 || code === 9))) result += char
    else if (!keepLineBreaks) result += ' '
  }
  return result
}

const singleLine = (min: number, max: number) =>
  z
    .string()
    .transform((value) => removeControlChars(value, false).replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(min).max(max))

/** Free text keeps its line breaks; other control characters are removed. */
const multiLine = (min: number, max: number) =>
  z
    .string()
    .transform((value) => removeControlChars(value.replaceAll('\r\n', '\n'), true).trim())
    .pipe(z.string().min(min).max(max))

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
