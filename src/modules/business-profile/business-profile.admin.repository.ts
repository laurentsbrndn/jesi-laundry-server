import type { DbTransaction } from '../../core/db/transaction.js'
import { mediaSelect } from '../media/index.js'

type ProfileDb = Pick<DbTransaction, 'businessProfile'>

const adminSelect = {
  name: true,
  legalName: true,
  tagline: true,
  about: true,
  whatsappNumber: true,
  whatsappGreeting: true,
  phone: true,
  email: true,
  instagramUrl: true,
  tiktokUrl: true,
  facebookUrl: true,
  googleBusinessUrl: true,
  foundedYear: true,
  timezone: true,
  metaTitle: true,
  metaDescription: true,
  logoId: true,
  ogImageId: true,
  updatedAt: true,
  logo: { select: mediaSelect },
  ogImage: { select: mediaSelect },
} as const

export interface BusinessProfileChanges {
  name?: string
  legalName?: string | null
  tagline?: string | null
  about?: string | null
  whatsappNumber?: string
  whatsappGreeting?: string | null
  phone?: string | null
  email?: string | null
  instagramUrl?: string | null
  tiktokUrl?: string | null
  facebookUrl?: string | null
  googleBusinessUrl?: string | null
  foundedYear?: number | null
  timezone?: string
  metaTitle?: string | null
  metaDescription?: string | null
  logoId?: string | null
  ogImageId?: string | null
}

export function createBusinessProfileAdminRepository(client: ProfileDb) {
  return {
    /** The singleton row (id = 1). */
    find(tx?: ProfileDb) {
      return (tx ?? client).businessProfile.findUnique({ where: { id: 1 }, select: adminSelect })
    },

    create(data: BusinessProfileChanges & { name: string; whatsappNumber: string }, tx: ProfileDb) {
      return tx.businessProfile.create({ data: { id: 1, ...data }, select: adminSelect })
    },

    update(data: BusinessProfileChanges, tx: ProfileDb) {
      return tx.businessProfile.update({ where: { id: 1 }, data, select: adminSelect })
    },
  }
}

export type BusinessProfileAdminRepository = ReturnType<typeof createBusinessProfileAdminRepository>
export type BusinessProfileAdminRow = NonNullable<
  Awaited<ReturnType<BusinessProfileAdminRepository['find']>>
>
