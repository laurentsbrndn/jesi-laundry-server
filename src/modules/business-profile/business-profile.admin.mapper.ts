import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { BusinessProfileAdminRow } from './business-profile.admin.repository.js'

export interface BusinessProfileAdminDto {
  name: string
  legalName: string | null
  tagline: string | null
  about: string | null
  whatsappNumber: string
  whatsappGreeting: string | null
  phone: string | null
  email: string | null
  instagramUrl: string | null
  tiktokUrl: string | null
  facebookUrl: string | null
  googleBusinessUrl: string | null
  foundedYear: number | null
  timezone: string
  metaTitle: string | null
  metaDescription: string | null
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
    tagline: row.tagline,
    about: row.about,
    whatsappNumber: row.whatsappNumber,
    whatsappGreeting: row.whatsappGreeting,
    phone: row.phone,
    email: row.email,
    instagramUrl: row.instagramUrl,
    tiktokUrl: row.tiktokUrl,
    facebookUrl: row.facebookUrl,
    googleBusinessUrl: row.googleBusinessUrl,
    foundedYear: row.foundedYear,
    timezone: row.timezone,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    logoId: row.logoId,
    ogImageId: row.ogImageId,
    logo: toNullableMediaDto(row.logo),
    ogImage: toNullableMediaDto(row.ogImage),
    updatedAt: row.updatedAt.toISOString(),
  }
}
