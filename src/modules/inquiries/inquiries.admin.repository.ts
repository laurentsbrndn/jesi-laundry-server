import type { DbTransaction } from '../../core/db/transaction.js'
import { DEFAULT_LOCALE } from '../../core/i18n/locales.js'
import type { InquiryStatus, InquiryType } from '../../generated/prisma/client.js'

type InquiriesDb = Pick<DbTransaction, 'inquiry'>

/** `ipHash` and `userAgent` are deliberately not selected: they never leave the database. */
const inquirySelect = {
  id: true,
  type: true,
  status: true,
  name: true,
  phone: true,
  email: true,
  message: true,
  pickupAddress: true,
  preferredPickupAt: true,
  adminNote: true,
  notifiedAt: true,
  createdAt: true,
  updatedAt: true,
  /** The service is named in the default language (admin staff read the default language). */
  service: {
    select: {
      id: true,
      slug: true,
      translations: { where: { locale: DEFAULT_LOCALE }, select: { locale: true, name: true } },
    },
  },
  outlet: { select: { id: true, name: true, slug: true } },
  handledBy: { select: { id: true, name: true } },
} as const

export interface InquiryFilter {
  status?: InquiryStatus
  type?: InquiryType
  serviceId?: string
  outletId?: string
  from?: Date
  to?: Date
  q?: string
  /** A piece of an E.164 number derived from `q`, when `q` looks like a phone number. */
  phoneFragment?: string
  skip: number
  take: number
}

export interface InquiryChanges {
  status?: InquiryStatus
  adminNote?: string | null
  handledById: string
}

export function createInquiriesAdminRepository(client: InquiriesDb) {
  return {
    async findPage(filter: InquiryFilter) {
      const text = (value: string) => ({ contains: value, mode: 'insensitive' as const })
      const where = {
        ...(filter.status !== undefined && { status: filter.status }),
        ...(filter.type !== undefined && { type: filter.type }),
        ...(filter.serviceId !== undefined && { serviceId: filter.serviceId }),
        ...(filter.outletId !== undefined && { outletId: filter.outletId }),
        ...((filter.from !== undefined || filter.to !== undefined) && {
          createdAt: {
            ...(filter.from !== undefined && { gte: filter.from }),
            ...(filter.to !== undefined && { lte: filter.to }),
          },
        }),
        ...(filter.q !== undefined && {
          OR: [
            { name: text(filter.q) },
            { email: text(filter.q) },
            { message: text(filter.q) },
            { phone: { contains: filter.q } },
            ...(filter.phoneFragment !== undefined
              ? [{ phone: { contains: filter.phoneFragment } }]
              : []),
          ],
        }),
      }
      const [items, total] = await Promise.all([
        client.inquiry.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: filter.skip,
          take: filter.take,
          select: inquirySelect,
        }),
        client.inquiry.count({ where }),
      ])
      return { items, total }
    },

    find(id: string, tx?: InquiriesDb) {
      return (tx ?? client).inquiry.findUnique({ where: { id }, select: inquirySelect })
    },

    update(id: string, data: InquiryChanges, tx: InquiriesDb) {
      return tx.inquiry.update({ where: { id }, data, select: inquirySelect })
    },

    async delete(id: string, tx: InquiriesDb): Promise<void> {
      await tx.inquiry.delete({ where: { id }, select: { id: true } })
    },
  }
}

export type InquiriesAdminRepository = ReturnType<typeof createInquiriesAdminRepository>
export type InquiryAdminRow = NonNullable<Awaited<ReturnType<InquiriesAdminRepository['find']>>>
