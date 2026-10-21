import { minutesToHHmm } from '../../core/utils/time.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type {
  OutletAdminDetailRow,
  OutletAdminRow,
  ServiceAreaRow,
} from './outlets.admin.repository.js'

export interface OutletAdminDto {
  id: string
  name: string
  slug: string
  addressLine: string
  village: string | null
  district: string
  city: string
  province: string
  postalCode: string | null
  latitude: number
  longitude: number
  googlePlaceId: string | null
  googleMapsUrl: string | null
  phone: string | null
  whatsappNumber: string | null
  photoId: string | null
  photo: MediaDto | null
  isPrimary: boolean
  isActive: boolean
  sortOrder: number
  /** ISO 8601 UTC. */
  createdAt: string
  updatedAt: string
}

export interface ServiceAreaAdminDto {
  id: string
  outletId: string
  name: string
  /** Integer Rupiah. */
  deliveryFee: number
  freeDeliveryMinOrder: number | null
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface OperatingHourAdminDto {
  dayOfWeek: number
  isClosed: boolean
  opensAt: string | null
  closesAt: string | null
}

export interface OutletAdminDetailDto extends OutletAdminDto {
  operatingHours: OperatingHourAdminDto[]
  serviceAreas: ServiceAreaAdminDto[]
}

export function toOutletAdminDto(row: OutletAdminRow): OutletAdminDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    addressLine: row.addressLine,
    village: row.village,
    district: row.district,
    city: row.city,
    province: row.province,
    postalCode: row.postalCode,
    latitude: row.latitude,
    longitude: row.longitude,
    googlePlaceId: row.googlePlaceId,
    googleMapsUrl: row.googleMapsUrl,
    phone: row.phone,
    whatsappNumber: row.whatsappNumber,
    photoId: row.photoId,
    photo: toNullableMediaDto(row.photo),
    isPrimary: row.isPrimary,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function toServiceAreaAdminDto(row: ServiceAreaRow): ServiceAreaAdminDto {
  return {
    id: row.id,
    outletId: row.outletId,
    name: row.name,
    deliveryFee: row.deliveryFee,
    freeDeliveryMinOrder: row.freeDeliveryMinOrder,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function toOutletAdminDetailDto(row: OutletAdminDetailRow): OutletAdminDetailDto {
  return {
    ...toOutletAdminDto(row),
    operatingHours: row.operatingHours.map((hours) => ({
      dayOfWeek: hours.dayOfWeek,
      isClosed: hours.isClosed,
      opensAt:
        hours.isClosed || hours.opensAtMinute === null ? null : minutesToHHmm(hours.opensAtMinute),
      closesAt:
        hours.isClosed || hours.closesAtMinute === null
          ? null
          : minutesToHHmm(hours.closesAtMinute),
    })),
    serviceAreas: row.serviceAreas.map(toServiceAreaAdminDto),
  }
}
