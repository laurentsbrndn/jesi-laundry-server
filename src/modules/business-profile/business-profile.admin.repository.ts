import type { DbTransaction } from '../../core/db/transaction.js'
import { definedFields } from '../../core/utils/object.js'
import { mediaSelect } from '../media/index.js'

type ProfileDb = Pick<DbTransaction, 'businessProfile' | 'businessProfileTranslation'>

const adminSelect = {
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
    select: {
      locale: true,
      tagline: true,
      about: true,
      whatsappGreeting: true,
      metaTitle: true,
      metaDescription: true,
    },
  },
  logoId: true,
  ogImageId: true,
  updatedAt: true,
  logo: { select: mediaSelect },
  ogImage: { select: mediaSelect },
} as const

export interface ProfileText {
  tagline?: string | null | undefined
  about?: string | null | undefined
  whatsappGreeting?: string | null | undefined
  metaTitle?: string | null | undefined
  metaDescription?: string | null | undefined
}

export interface BusinessProfileChanges {
  name?: string
  legalName?: string | null
  whatsappNumber?: string
  phone?: string | null
  email?: string | null
  instagramUrl?: string | null
  tiktokUrl?: string | null
  facebookUrl?: string | null
  googleBusinessUrl?: string | null
  foundedYear?: number | null
  timezone?: string
  logoId?: string | null
  ogImageId?: string | null
}

const textData = (text: ProfileText) =>
  definedFields({
    tagline: text.tagline,
    about: text.about,
    whatsappGreeting: text.whatsappGreeting,
    metaTitle: text.metaTitle,
    metaDescription: text.metaDescription,
  })

export function createBusinessProfileAdminRepository(client: ProfileDb) {
  return {
    /** The singleton row (id = 1). */
    find(tx?: ProfileDb) {
      return (tx ?? client).businessProfile.findUnique({ where: { id: 1 }, select: adminSelect })
    },

    create(
      data: BusinessProfileChanges & { name: string; whatsappNumber: string },
      translations: Record<string, ProfileText>,
      tx: ProfileDb,
    ) {
      return tx.businessProfile.create({
        data: {
          id: 1,
          ...data,
          translations: {
            create: Object.entries(translations).map(([locale, text]) => ({
              locale,
              ...textData(text),
            })),
          },
        },
        select: adminSelect,
      })
    },

    update(
      data: BusinessProfileChanges,
      translations: Record<string, ProfileText> | undefined,
      tx: ProfileDb,
    ) {
      return tx.businessProfile.update({
        where: { id: 1 },
        data: {
          ...data,
          ...(translations !== undefined && {
            translations: {
              upsert: Object.entries(translations).map(([locale, text]) => ({
                where: { profileId_locale: { profileId: 1, locale } },
                create: { locale, ...textData(text) },
                update: textData(text),
              })),
            },
          }),
        },
        select: adminSelect,
      })
    },

    async deleteTranslation(locale: string, tx: ProfileDb): Promise<number> {
      const result = await tx.businessProfileTranslation.deleteMany({
        where: { profileId: 1, locale },
      })
      return result.count
    },
  }
}

export type BusinessProfileAdminRepository = ReturnType<typeof createBusinessProfileAdminRepository>
export type BusinessProfileAdminRow = NonNullable<
  Awaited<ReturnType<BusinessProfileAdminRepository['find']>>
>
