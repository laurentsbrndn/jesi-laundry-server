import type { DbTransaction } from '../../core/db/transaction.js'
import { mediaSelect } from '../media/index.js'

type OutletsDb = Pick<DbTransaction, 'outlet' | 'operatingHour' | 'serviceArea'>

const outletSelect = {
  id: true,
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
  photoId: true,
  isPrimary: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  photo: { select: mediaSelect },
} as const

const areaSelect = {
  id: true,
  outletId: true,
  name: true,
  deliveryFee: true,
  freeDeliveryMinOrder: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const

export interface OutletData {
  name: string
  slug: string
  addressLine: string
  village?: string | null
  district: string
  city: string
  province: string
  postalCode?: string | null
  latitude: number
  longitude: number
  googlePlaceId?: string | null
  googleMapsUrl?: string | null
  phone?: string | null
  whatsappNumber?: string | null
  photoId?: string | null
  isActive: boolean
  isPrimary: boolean
  sortOrder: number
}

export type OutletChanges = Partial<Omit<OutletData, 'isPrimary' | 'sortOrder'>>

export interface HoursRow {
  dayOfWeek: number
  isClosed: boolean
  opensAtMinute: number | null
  closesAtMinute: number | null
}

export interface ServiceAreaData {
  name: string
  deliveryFee: number
  freeDeliveryMinOrder?: number | null
  isActive: boolean
  sortOrder: number
}

export type ServiceAreaChanges = Partial<Omit<ServiceAreaData, 'sortOrder'>>

export function createOutletsAdminRepository(client: OutletsDb) {
  return {
    async findPage(filter: { q?: string; isActive?: boolean; skip: number; take: number }) {
      const where = {
        ...(filter.isActive !== undefined && { isActive: filter.isActive }),
        ...(filter.q !== undefined && {
          OR: [
            { name: { contains: filter.q, mode: 'insensitive' as const } },
            { city: { contains: filter.q, mode: 'insensitive' as const } },
            { slug: { contains: filter.q, mode: 'insensitive' as const } },
          ],
        }),
      }
      const [items, total] = await Promise.all([
        client.outlet.findMany({
          where,
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          skip: filter.skip,
          take: filter.take,
          select: outletSelect,
        }),
        client.outlet.count({ where }),
      ])
      return { items, total }
    },

    findSummary(id: string, tx?: OutletsDb) {
      return (tx ?? client).outlet.findUnique({ where: { id }, select: outletSelect })
    },

    findDetail(id: string, tx?: OutletsDb) {
      return (tx ?? client).outlet.findUnique({
        where: { id },
        select: {
          ...outletSelect,
          operatingHours: {
            orderBy: { dayOfWeek: 'asc' },
            select: { dayOfWeek: true, isClosed: true, opensAtMinute: true, closesAtMinute: true },
          },
          serviceAreas: {
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
            select: areaSelect,
          },
        },
      })
    },

    async slugTaken(slug: string, exceptId?: string, tx?: OutletsDb): Promise<boolean> {
      const row = await (tx ?? client).outlet.findFirst({
        where: { slug, ...(exceptId !== undefined && { id: { not: exceptId } }) },
        select: { id: true },
      })
      return row !== null
    },

    async hasPrimary(tx: OutletsDb): Promise<boolean> {
      return (await tx.outlet.count({ where: { isPrimary: true } })) > 0
    },

    async nextSortOrder(tx: OutletsDb): Promise<number> {
      const result = await tx.outlet.aggregate({ _max: { sortOrder: true } })
      return (result._max.sortOrder ?? 0) + 1
    },

    create(data: OutletData, tx: OutletsDb) {
      return tx.outlet.create({ data, select: outletSelect })
    },

    update(id: string, data: OutletChanges, tx: OutletsDb) {
      return tx.outlet.update({ where: { id }, data, select: outletSelect })
    },

    async delete(id: string, tx: OutletsDb): Promise<void> {
      await tx.outlet.delete({ where: { id }, select: { id: true } })
    },

    async clearPrimary(tx: OutletsDb): Promise<void> {
      await tx.outlet.updateMany({ where: { isPrimary: true }, data: { isPrimary: false } })
    },

    async markPrimary(id: string, tx: OutletsDb): Promise<void> {
      await tx.outlet.update({ where: { id }, data: { isPrimary: true }, select: { id: true } })
    },

    async replaceHours(outletId: string, hours: readonly HoursRow[], tx: OutletsDb): Promise<void> {
      await tx.operatingHour.deleteMany({ where: { outletId } })
      await tx.operatingHour.createMany({ data: hours.map((entry) => ({ outletId, ...entry })) })
    },

    async findExistingIds(ids: readonly string[], tx: OutletsDb): Promise<string[]> {
      const rows = await tx.outlet.findMany({
        where: { id: { in: [...ids] } },
        select: { id: true },
      })
      return rows.map((row) => row.id)
    },

    async setSortOrder(id: string, sortOrder: number, tx: OutletsDb): Promise<void> {
      await tx.outlet.update({ where: { id }, data: { sortOrder }, select: { id: true } })
    },

    // Service areas

    findAreas(outletId: string, tx?: OutletsDb) {
      return (tx ?? client).serviceArea.findMany({
        where: { outletId },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: areaSelect,
      })
    },

    findArea(id: string, tx?: OutletsDb) {
      return (tx ?? client).serviceArea.findUnique({ where: { id }, select: areaSelect })
    },

    async areaNameTaken(
      outletId: string,
      name: string,
      exceptId: string | undefined,
      tx: OutletsDb,
    ) {
      const row = await tx.serviceArea.findFirst({
        where: { outletId, name, ...(exceptId !== undefined && { id: { not: exceptId } }) },
        select: { id: true },
      })
      return row !== null
    },

    async nextAreaSortOrder(outletId: string, tx: OutletsDb): Promise<number> {
      const result = await tx.serviceArea.aggregate({
        where: { outletId },
        _max: { sortOrder: true },
      })
      return (result._max.sortOrder ?? 0) + 1
    },

    createArea(outletId: string, data: ServiceAreaData, tx: OutletsDb) {
      return tx.serviceArea.create({ data: { outletId, ...data }, select: areaSelect })
    },

    updateArea(id: string, data: ServiceAreaChanges, tx: OutletsDb) {
      return tx.serviceArea.update({ where: { id }, data, select: areaSelect })
    },

    async deleteArea(id: string, tx: OutletsDb): Promise<void> {
      await tx.serviceArea.delete({ where: { id }, select: { id: true } })
    },

    async findAreaIdsOfOutlet(
      outletId: string,
      ids: readonly string[],
      tx: OutletsDb,
    ): Promise<string[]> {
      const rows = await tx.serviceArea.findMany({
        where: { outletId, id: { in: [...ids] } },
        select: { id: true },
      })
      return rows.map((row) => row.id)
    },

    async setAreaSortOrder(id: string, sortOrder: number, tx: OutletsDb): Promise<void> {
      await tx.serviceArea.update({ where: { id }, data: { sortOrder }, select: { id: true } })
    },
  }
}

export type OutletsAdminRepository = ReturnType<typeof createOutletsAdminRepository>
export type OutletAdminRow = NonNullable<Awaited<ReturnType<OutletsAdminRepository['findSummary']>>>
export type OutletAdminDetailRow = NonNullable<
  Awaited<ReturnType<OutletsAdminRepository['findDetail']>>
>
export type ServiceAreaRow = NonNullable<Awaited<ReturnType<OutletsAdminRepository['findArea']>>>
