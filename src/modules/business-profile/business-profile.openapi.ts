import { z } from 'zod'
import { describesDto, nullableMedia } from '../../openapi/common.js'
import type { BusinessProfileDto } from './business-profile.mapper.js'

/** The public business profile, as shown in `/site`. */
export const businessProfileSchema = describesDto<BusinessProfileDto>()(
  z
    .strictObject({
      name: z.string(),
      legalName: z.string().nullable(),
      tagline: z.string().nullable(),
      about: z.string().nullable(),
      phone: z.string().nullable(),
      email: z.string().nullable(),
      whatsappNumber: z.string().meta({ description: 'E.164, for example +6281234567890.' }),
      whatsappUrl: z.string().meta({ format: 'uri', description: 'wa.me link with the greeting.' }),
      social: z.strictObject({
        instagramUrl: z.string().nullable(),
        tiktokUrl: z.string().nullable(),
        facebookUrl: z.string().nullable(),
        googleBusinessUrl: z.string().nullable(),
      }),
      foundedYear: z.int().nullable(),
      timezone: z.string().meta({ description: 'IANA time zone, for example Asia/Jakarta.' }),
      seo: z.strictObject({ title: z.string().nullable(), description: z.string().nullable() }),
      logo: nullableMedia,
      ogImage: nullableMedia,
      fallback: z.boolean().meta({
        description:
          'True when a text is in the default language because the requested one is missing.',
      }),
    })
    .meta({ id: 'BusinessProfile' }),
)
