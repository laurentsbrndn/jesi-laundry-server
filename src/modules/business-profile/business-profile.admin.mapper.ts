import { toTranslationMap } from '../../core/i18n/pick.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { BusinessProfileAdminRow } from './business-profile.admin.repository.js'

export interface ProfileTextDto {
  tagline: string | null
  about: string | null
  whatsappGreeting: string | null
  metaTitle: string | null
  metaDescription: string | null
}

export interface BusinessProfileAdminDto {
  name: string
  legalName: string | null
  /** Every language that has a translation, keyed by language code. */
  translations: Record<string, ProfileTextDto>
  whatsappNumber: string
  phone: string | null
  email: string | null
  instagramUrl: string | null
  tiktokUrl: string | null
  facebookUrl: string | null
  googleBusinessUrl: string | null
  foundedYear: number | null
  timezone: string
  logoId: string | null
  ogImageId: string | null
  logo: MediaDto | null
  ogImage: MediaDto | null
  /** ISO 8601 UTC. */
  updatedAt: string
}

export function toBusinessProfileAdminDto(row: BusinessProfileAdminRow): BusinessProfileAdminDto {
  return {
    name: row.name,
    legalName: row.legalName,
    translations: toTranslationMap(row.translations, (text) => ({
      tagline: text.tagline,
      about: text.about,
      whatsappGreeting: text.whatsappGreeting,
      metaTitle: text.metaTitle,
      metaDescription: text.metaDescription,
    })),
    whatsappNumber: row.whatsappNumber,
    phone: row.phone,
    email: row.email,
    instagramUrl: row.instagramUrl,
    tiktokUrl: row.tiktokUrl,
    facebookUrl: row.facebookUrl,
    googleBusinessUrl: row.googleBusinessUrl,
    foundedYear: row.foundedYear,
    timezone: row.timezone,
    logoId: row.logoId,
    ogImageId: row.ogImageId,
    logo: toNullableMediaDto(row.logo),
    ogImage: toNullableMediaDto(row.ogImage),
    updatedAt: row.updatedAt.toISOString(),
  }
}
