import type { PrismaClient } from '../../generated/prisma/client.js'
import { mediaSelect } from '../media/index.js'

type OutletClient = Pick<PrismaClient, 'outlet'>

/** Hard cap so a list can never be unbounded (the API has no public pagination for outlets). */
const MAX_OUTLETS = 100

const outletSelect = {
  name: true,
  slug: true,
  addressLine: true,
  village: true,
  district: true,
  city: true,
  province: true,
  postalCode: true,
  latitude: true,
  longitude: true,
  googlePlaceId: true,
  googleMapsUrl: true,
  phone: true,
  whatsappNumber: true,
  isPrimary: true,
  photo: { select: mediaSelect },
  operatingHours: {
    orderBy: { dayOfWeek: 'asc' },
    select: { dayOfWeek: true, isClosed: true, opensAtMinute: true, closesAtMinute: true },
  },
} as const

export function createOutletsRepository(client: OutletClient) {
  return {
    findActive() {
      return client.outlet.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        take: MAX_OUTLETS,
        select: outletSelect,
      })
    },

    findActiveBySlug(slug: string) {
      return client.outlet.findFirst({
        where: { slug, isActive: true },
        select: {
          ...outletSelect,
          serviceAreas: {
            where: { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
            select: { name: true, deliveryFee: true, freeDeliveryMinOrder: true },
          },
        },
      })
    },

    /** Id of an active outlet, for modules that reference outlets by slug. */
    async findActiveId(slug: string): Promise<string | null> {
      const row = await client.outlet.findFirst({
        where: { slug, isActive: true },
        select: { id: true },
      })
      return row === null ? null : row.id
    },

    findPrimary() {
      return client.outlet.findFirst({
        where: { isActive: true, isPrimary: true },
        select: outletSelect,
      })
    },
  }
}

export type OutletsRepository = ReturnType<typeof createOutletsRepository>
export type OutletRow = Awaited<ReturnType<OutletsRepository['findActive']>>[number]
export type OutletDetailRow = NonNullable<
  Awaited<ReturnType<OutletsRepository['findActiveBySlug']>>
>
