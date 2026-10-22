import { createTranslationPicker } from '../../core/i18n/pick.js'
import { whatsappUrl } from '../../core/utils/whatsapp-url.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { BusinessProfileRow } from './business-profile.repository.js'

export interface BusinessProfileDto {
  name: string
  legalName: string | null
  tagline: string | null
  about: string | null
  phone: string | null
  email: string | null
  whatsappNumber: string
  whatsappUrl: string
  social: {
    instagramUrl: string | null
    tiktokUrl: string | null
    facebookUrl: string | null
    googleBusinessUrl: string | null
  }
  foundedYear: number | null
  timezone: string
  seo: { title: string | null; description: string | null }
  logo: MediaDto | null
  ogImage: MediaDto | null
  /** True when the texts are in the default language because the requested one is missing. */
  fallback: boolean
}

export function toBusinessProfileDto(row: BusinessProfileRow, locale: string): BusinessProfileDto {
  const picker = createTranslationPicker(locale)
  const text = picker.pick(row.translations)
  return {
    name: row.name,
    legalName: row.legalName,
    tagline: text.tagline,
    about: text.about,
    phone: row.phone,
    email: row.email,
    whatsappNumber: row.whatsappNumber,
    whatsappUrl: whatsappUrl(row.whatsappNumber, text.whatsappGreeting),
    social: {
      instagramUrl: row.instagramUrl,
      tiktokUrl: row.tiktokUrl,
      facebookUrl: row.facebookUrl,
      googleBusinessUrl: row.googleBusinessUrl,
    },
    foundedYear: row.foundedYear,
    timezone: row.timezone,
    seo: { title: text.metaTitle, description: text.metaDescription },
    logo: toNullableMediaDto(row.logo),
    ogImage: toNullableMediaDto(row.ogImage),
    fallback: picker.fellBack,
  }
}
