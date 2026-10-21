import { z } from 'zod'
import { nullableField } from '../../core/utils/nullable.js'
import { paginationQuery } from '../../core/utils/pagination.js'
import { phoneSchema } from '../../core/utils/phone.js'
import { booleanFlag } from '../../core/utils/query.js'
import { MAX_SLUG_LENGTH, slugSchema } from '../../core/utils/slug.js'
import { singleLine } from '../../core/utils/text.js'
import { hhmmSchema, hhmmToMinutes } from '../../core/utils/time.js'
import { URL_ALLOWLISTS, httpsUrl } from '../../core/utils/url.js'

export const MAX_RUPIAH = 100_000_000

export const idParams = z.object({ id: z.uuid() })

export const listOutletsQuery = paginationQuery.extend({
  q: z.string().trim().min(1).max(100).optional(),
  isActive: booleanFlag.optional(),
})

const slug = slugSchema.max(MAX_SLUG_LENGTH)
const latitude = z.number().min(-90).max(90)
const longitude = z.number().min(-180).max(180)
const optionalPhone = nullableField(phoneSchema)

/** Fields shared by create and update. Update makes all of them optional (see below). */
const outletFields = {
  name: singleLine(2, 100),
  slug,
  addressLine: singleLine(1, 255),
  village: nullableField(singleLine(1, 100)),
  district: singleLine(1, 100),
  city: singleLine(1, 100),
  province: singleLine(1, 100),
  postalCode: nullableField(
    z
      .string()
      .trim()
      .regex(/^\d{5}$/, 'Must be a 5-digit postal code'),
  ),
  latitude,
  longitude,
  googlePlaceId: nullableField(
    z
      .string()
      .trim()
      .max(255)
      .regex(/^[A-Za-z0-9_-]+$/, 'Not a valid Google Place ID'),
  ),
  googleMapsUrl: nullableField(httpsUrl(URL_ALLOWLISTS.googleMaps, 500)),
  phone: optionalPhone,
  whatsappNumber: optionalPhone,
  photoId: nullableField(z.uuid()),
  isActive: z.boolean(),
}

/** `isPrimary` is deliberately absent: it changes only through set-primary. */
export const createOutletBody = z.object({
  name: outletFields.name,
  slug: outletFields.slug.optional(),
  addressLine: outletFields.addressLine,
  village: outletFields.village.optional(),
  district: outletFields.district,
  city: outletFields.city,
  province: outletFields.province,
  postalCode: outletFields.postalCode.optional(),
  latitude: outletFields.latitude,
  longitude: outletFields.longitude,
  googlePlaceId: outletFields.googlePlaceId.optional(),
  googleMapsUrl: outletFields.googleMapsUrl.optional(),
  phone: outletFields.phone.optional(),
  whatsappNumber: outletFields.whatsappNumber.optional(),
  photoId: outletFields.photoId.optional(),
  isActive: outletFields.isActive.default(true),
})

export const updateOutletBody = z
  .object({
    name: outletFields.name.optional(),
    slug: outletFields.slug.optional(),
    addressLine: outletFields.addressLine.optional(),
    village: outletFields.village.optional(),
    district: outletFields.district.optional(),
    city: outletFields.city.optional(),
    province: outletFields.province.optional(),
    postalCode: outletFields.postalCode.optional(),
    latitude: outletFields.latitude.optional(),
    longitude: outletFields.longitude.optional(),
    googlePlaceId: outletFields.googlePlaceId.optional(),
    googleMapsUrl: outletFields.googleMapsUrl.optional(),
    phone: outletFields.phone.optional(),
    whatsappNumber: outletFields.whatsappNumber.optional(),
    photoId: outletFields.photoId.optional(),
    isActive: outletFields.isActive.optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to change',
  })

const hoursEntry = z.discriminatedUnion('isClosed', [
  z.strictObject({ dayOfWeek: z.number().int().min(1).max(7), isClosed: z.literal(true) }),
  z.strictObject({
    dayOfWeek: z.number().int().min(1).max(7),
    isClosed: z.literal(false),
    opensAt: hhmmSchema,
    closesAt: hhmmSchema,
  }),
])

/** PUT body: exactly seven days, each closed or open with a closing time after the opening time. */
export const operatingHoursBody = z.object({
  hours: z
    .array(hoursEntry)
    .length(7)
    .superRefine((entries, ctx) => {
      const days = new Set(entries.map((entry) => entry.dayOfWeek))
      if (days.size !== 7) {
        ctx.addIssue({
          code: 'custom',
          message: 'Each day from 1 (Monday) to 7 (Sunday) exactly once',
        })
      }
      for (const [index, entry] of entries.entries()) {
        if (!entry.isClosed && hhmmToMinutes(entry.closesAt) <= hhmmToMinutes(entry.opensAt)) {
          ctx.addIssue({
            code: 'custom',
            path: [index, 'closesAt'],
            message: 'Closing time must be after the opening time',
          })
        }
      }
    })
    .transform((entries) =>
      entries
        .map((entry) =>
          entry.isClosed
            ? {
                dayOfWeek: entry.dayOfWeek,
                isClosed: true as const,
                opensAtMinute: null,
                closesAtMinute: null,
              }
            : {
                dayOfWeek: entry.dayOfWeek,
                isClosed: false as const,
                opensAtMinute: hhmmToMinutes(entry.opensAt),
                closesAtMinute: hhmmToMinutes(entry.closesAt),
              },
        )
        .sort((a, b) => a.dayOfWeek - b.dayOfWeek),
    ),
})

const rupiah = z.number().int().min(0).max(MAX_RUPIAH)

export const serviceAreaParams = z.object({ id: z.uuid() })

export const createServiceAreaBody = z.object({
  name: singleLine(2, 100),
  deliveryFee: rupiah.default(0),
  freeDeliveryMinOrder: nullableField(rupiah).optional(),
  isActive: z.boolean().default(true),
})

export const updateServiceAreaBody = z
  .object({
    name: singleLine(2, 100).optional(),
    deliveryFee: rupiah.optional(),
    freeDeliveryMinOrder: nullableField(rupiah).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    error: 'Provide at least one field to change',
  })

export type CreateOutletBody = z.output<typeof createOutletBody>
export type UpdateOutletBody = z.output<typeof updateOutletBody>
export type OperatingHoursBody = z.output<typeof operatingHoursBody>
export type CreateServiceAreaBody = z.output<typeof createServiceAreaBody>
export type UpdateServiceAreaBody = z.output<typeof updateServiceAreaBody>
