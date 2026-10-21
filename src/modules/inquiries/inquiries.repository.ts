import type { PrismaClient } from '../../generated/prisma/client.js'

type InquiriesClient = Pick<PrismaClient, 'inquiry'>

export interface NewInquiry {
  type: 'GENERAL' | 'PICKUP_REQUEST' | 'PRICE_QUESTION' | 'COMPLAINT'
  name: string
  /** E.164, e.g. "+6281234567890". */
  phone: string
  email?: string
  message: string
  serviceId?: string
  outletId?: string
  pickupAddress?: string
  preferredPickupAt?: Date
  status: 'NEW' | 'SPAM'
  /** sha256(ip + IP_HASH_SALT); the raw IP is never stored. */
  ipHash: string
  userAgent?: string
}

export function createInquiriesRepository(client: InquiriesClient) {
  return {
    async create(data: NewInquiry): Promise<{ id: string; createdAt: Date }> {
      return client.inquiry.create({ data, select: { id: true, createdAt: true } })
    },

    async markNotified(id: string, at: Date): Promise<void> {
      await client.inquiry.update({ where: { id }, data: { notifiedAt: at }, select: { id: true } })
    },
  }
}

export type InquiriesRepository = ReturnType<typeof createInquiriesRepository>
