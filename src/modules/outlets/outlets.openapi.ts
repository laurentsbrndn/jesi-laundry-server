import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { slugParams } from '../../core/utils/slug.js'
import {
  CACHE_NOTE,
  localizedDataOf,
  describesDto,
  errorResponses,
  jsonResponse,
  nullableMedia,
} from '../../openapi/common.js'
import { langQuery } from '../../core/i18n/schema.js'
import type { OutletDetailDto, OutletDto } from './outlets.mapper.js'

const operatingHour = z.strictObject({
  dayOfWeek: z.int().min(1).max(7).meta({ description: '1 = Monday … 7 = Sunday.' }),
  isClosed: z.boolean(),
  opensAt: z.string().nullable().meta({ description: 'HH:mm in the outlet time zone.' }),
  closesAt: z.string().nullable(),
})

export const outletSchema = describesDto<OutletDto>()(
  z
    .strictObject({
      name: z.string(),
      slug: z.string(),
      isPrimary: z.boolean(),
      address: z.strictObject({
        line: z.string(),
        village: z.string().nullable(),
        district: z.string(),
        city: z.string(),
        province: z.string(),
        postalCode: z.string().nullable(),
        full: z.string().meta({ description: 'The whole address on one line.' }),
      }),
      location: z.strictObject({
        lat: z.number(),
        lng: z.number(),
        googlePlaceId: z.string().nullable(),
        googleMapsUrl: z.string().nullable(),
        directionsUrl: z.string().meta({ format: 'uri' }),
        searchUrl: z.string().meta({ format: 'uri' }),
      }),
      contact: z.strictObject({
        phone: z.string().nullable(),
        whatsappUrl: z.string().nullable(),
      }),
      timezone: z.string(),
      operatingHours: z.array(operatingHour),
      photo: nullableMedia,
      fallback: z.boolean().meta({
        description:
          'True when a text is in the default language because the requested one is missing.',
      }),
    })
    .meta({ id: 'Outlet' }),
)

export const outletDetailSchema = describesDto<OutletDetailDto>()(
  outletSchema
    .extend({
      serviceAreas: z.array(
        z.strictObject({
          name: z.string(),
          deliveryFee: z.int().meta({ description: 'Integer Rupiah; 0 means free.' }),
          freeDeliveryMinOrder: z.int().nullable().meta({ description: 'Integer Rupiah.' }),
        }),
      ),
    })
    .meta({ id: 'OutletDetail' }),
)

export const outletsPaths: ZodOpenApiPathsObject = {
  '/outlets': {
    get: {
      operationId: 'listOutlets',
      tags: ['Outlets'],
      summary: 'Active outlets',
      description: `The primary outlet comes first. The language only affects the WhatsApp greeting. ${CACHE_NOTE}`,
      requestParams: { query: langQuery },
      responses: {
        '200': jsonResponse(
          'Active outlets in display order',
          localizedDataOf(z.array(outletSchema)),
        ),
        ...errorResponses(429),
      },
    },
  },
  '/outlets/{slug}': {
    get: {
      operationId: 'getOutlet',
      tags: ['Outlets'],
      summary: 'One active outlet with its service areas',
      description: CACHE_NOTE,
      requestParams: { path: slugParams, query: langQuery },
      responses: {
        '200': jsonResponse('The outlet', localizedDataOf(outletDetailSchema)),
        ...errorResponses(400, 404, 429),
      },
    },
  },
}
