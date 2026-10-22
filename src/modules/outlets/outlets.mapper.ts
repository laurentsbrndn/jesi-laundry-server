import { formatFullAddress } from '../../core/utils/address.js'
import { directionsUrl, searchUrl } from '../../core/utils/maps-url.js'
import { minutesToHHmm } from '../../core/utils/time.js'
import { whatsappUrl } from '../../core/utils/whatsapp-url.js'
import type { ContactDefaults } from '../business-profile/index.js'
import { toNullableMediaDto, type MediaDto } from '../media/index.js'
import type { OutletDetailRow, OutletRow } from './outlets.repository.js'

export interface OutletDto {
  name: string
  slug: string
  isPrimary: boolean
  address: {
    line: string
    village: string | null
    district: string
    city: string
    province: string
    postalCode: string | null
    full: string
  }
  location: {
    lat: number
    lng: number
    googlePlaceId: string | null
    googleMapsUrl: string | null
    directionsUrl: string
    searchUrl: string
  }
  contact: { phone: string | null; whatsappUrl: string | null }
  timezone: string
  operatingHours: {
    dayOfWeek: number
    isClosed: boolean
    opensAt: string | null
    closesAt: string | null
  }[]
  photo: MediaDto | null
  /** True when the WhatsApp greeting is in the default language because the requested one is missing. */
  fallback: boolean
}

export interface OutletDetailDto extends OutletDto {
  serviceAreas: { name: string; deliveryFee: number; freeDeliveryMinOrder: number | null }[]
}

export function toOutletDto(row: OutletRow, defaults: ContactDefaults): OutletDto {
  const point = { lat: row.latitude, lng: row.longitude, googlePlaceId: row.googlePlaceId }
  const whatsappNumber = row.whatsappNumber ?? defaults.whatsappNumber
  return {
    name: row.name,
    slug: row.slug,
    isPrimary: row.isPrimary,
    address: {
      line: row.addressLine,
      village: row.village,
      district: row.district,
      city: row.city,
      province: row.province,
      postalCode: row.postalCode,
      full: formatFullAddress({
        line: row.addressLine,
        village: row.village,
        district: row.district,
        city: row.city,
        province: row.province,
        postalCode: row.postalCode,
      }),
    },
    location: {
      lat: row.latitude,
      lng: row.longitude,
      googlePlaceId: row.googlePlaceId,
      googleMapsUrl: row.googleMapsUrl,
      directionsUrl: directionsUrl(point),
      searchUrl: searchUrl(point),
    },
    contact: {
      phone: row.phone,
      whatsappUrl:
        whatsappNumber === null ? null : whatsappUrl(whatsappNumber, defaults.whatsappGreeting),
    },
    timezone: defaults.timezone,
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
    photo: toNullableMediaDto(row.photo),
    fallback: defaults.fallback,
  }
}

export function toOutletDetailDto(
  row: OutletDetailRow,
  defaults: ContactDefaults,
): OutletDetailDto {
  return {
    ...toOutletDto(row, defaults),
    serviceAreas: row.serviceAreas.map((area) => ({
      name: area.name,
      deliveryFee: area.deliveryFee,
      freeDeliveryMinOrder: area.freeDeliveryMinOrder,
    })),
  }
}
