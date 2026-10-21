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
}

export function toBusinessProfileDto(row: BusinessProfileRow): BusinessProfileDto {
  return {
    name: row.name,
    legalName: row.legalName,
    tagline: row.tagline,
    about: row.about,
    phone: row.phone,
    email: row.email,
    whatsappNumber: row.whatsappNumber,
    whatsappUrl: whatsappUrl(row.whatsappNumber, row.whatsappGreeting),
    social: {
      instagramUrl: row.instagramUrl,
      tiktokUrl: row.tiktokUrl,
      facebookUrl: row.facebookUrl,
      googleBusinessUrl: row.googleBusinessUrl,
    },
    foundedYear: row.foundedYear,
    timezone: row.timezone,
    seo: { title: row.metaTitle, description: row.metaDescription },
    logo: toNullableMediaDto(row.logo),
    ogImage: toNullableMediaDto(row.ogImage),
  }
}
