import { z } from 'zod'
import { localeParams, translationsBody } from '../../core/i18n/schema.js'
import { isValidTimeZone, nullableField } from '../../core/utils/nullable.js'
import { phoneSchema } from '../../core/utils/phone.js'
import { multiLine, singleLine } from '../../core/utils/text.js'
import { URL_ALLOWLISTS, httpsUrl } from '../../core/utils/url.js'

export const translationParams = localeParams

const profileText = z.object({
  tagline: nullableField(singleLine(1, 160)).optional(),
  about: nullableField(multiLine(1, 5000)).optional(),
  whatsappGreeting: nullableField(singleLine(1, 300)).optional(),
  metaTitle: nullableField(singleLine(1, 70)).optional(),
  metaDescription: nullableField(singleLine(1, 160)).optional(),
})

/**
 * PATCH body for the business profile. Every key is optional (partial update); optional columns can
 * be cleared with null or an empty string, while `name` and `whatsappNumber` can only be replaced.
 * Built per request so the year limit follows the clock.
 */
export function createUpdateBusinessProfileBody(now: () => Date) {
  return z
    .object({
      name: singleLine(2, 100).optional(),
      legalName: nullableField(singleLine(1, 150)).optional(),
      whatsappNumber: phoneSchema.optional(),
      phone: nullableField(phoneSchema).optional(),
      email: nullableField(
        z
          .email()
          .max(254)
          .transform((value) => value.toLowerCase()),
      ).optional(),
      instagramUrl: nullableField(httpsUrl(URL_ALLOWLISTS.instagram, 255)).optional(),
      tiktokUrl: nullableField(httpsUrl(URL_ALLOWLISTS.tiktok, 255)).optional(),
      facebookUrl: nullableField(httpsUrl(URL_ALLOWLISTS.facebook, 255)).optional(),
      googleBusinessUrl: nullableField(httpsUrl(URL_ALLOWLISTS.googleBusiness, 500)).optional(),
      foundedYear: nullableField(z.number().int().min(1900).max(now().getUTCFullYear())).optional(),
      timezone: z
        .string()
        .max(50)
        .refine(isValidTimeZone, { error: 'Must be an IANA time zone such as Asia/Jakarta' })
        .optional(),
      logoId: nullableField(z.uuid()).optional(),
      ogImageId: nullableField(z.uuid()).optional(),
      translations: translationsBody(profileText, { requireDefault: false }).optional(),
    })
    .refine((body) => Object.values(body).some((value) => value !== undefined), {
      error: 'Provide at least one field to change',
    })
}

export type UpdateBusinessProfileBody = z.output<ReturnType<typeof createUpdateBusinessProfileBody>>
