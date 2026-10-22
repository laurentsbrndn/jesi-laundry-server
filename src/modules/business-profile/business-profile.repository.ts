import { translationFilter } from '../../core/i18n/pick.js'
import type { PrismaClient } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type ProfileClient = Pick<PrismaClient, 'businessProfile'>

export function createBusinessProfileRepository(client: ProfileClient) {
  return {
    /** The singleton row (id = 1). */
    findProfile(locale: string) {
      return client.businessProfile.findUnique({
        where: { id: 1 },
        select: {
          name: true,
          legalName: true,
          whatsappNumber: true,
          phone: true,
          email: true,
          instagramUrl: true,
          tiktokUrl: true,
          facebookUrl: true,
          googleBusinessUrl: true,
          foundedYear: true,
          timezone: true,
          translations: {
            where: translationFilter(locale),
            select: {
              locale: true,
              tagline: true,
              about: true,
              whatsappGreeting: true,
              metaTitle: true,
              metaDescription: true,
            },
          },
          logo: { select: mediaSelect },
          ogImage: { select: mediaSelect },
        },
      })
    },
  }
}

export type BusinessProfileRepository = ReturnType<typeof createBusinessProfileRepository>
export type BusinessProfileRow = NonNullable<
  Awaited<ReturnType<BusinessProfileRepository['findProfile']>>
>
