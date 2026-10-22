import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  CACHE_NOTE,
  describesDto,
  errorResponses,
  jsonResponse,
  nullableMedia,
  localizedDataOf,
  localizedPagedOf,
} from '../../openapi/common.js'
import { langQuery } from '../../core/i18n/schema.js'
import type {
  CategoryDto,
  PriceDto,
  ServiceCardDto,
  ServiceDetailDto,
  ServiceDto,
} from './catalog.mapper.js'
import { serviceSlugParams, servicesQuery } from './catalog.schema.js'

export const priceSchema = describesDto<PriceDto>()(
  z
    .strictObject({
      label: z.string(),
      unit: z.string().meta({ description: 'KG, ITEM, PAIR, SQUARE_METER, or SET.' }),
      price: z.int().meta({ description: 'Integer Rupiah; 0 means free.' }),
      isStartingPrice: z.boolean().meta({ description: 'Show as "mulai dari" (starting from).' }),
      minQuantity: z.number().nullable(),
      turnaroundHours: z.int().nullable(),
      note: z.string().nullable(),
    })
    .meta({ id: 'Price' }),
)

const serviceCardSchema = describesDto<ServiceCardDto>()(
  z
    .strictObject({
      name: z.string(),
      slug: z.string(),
      summary: z.string(),
      isFeatured: z.boolean(),
      image: nullableMedia,
      prices: z.array(priceSchema),
    })
    .meta({ id: 'ServiceCard' }),
)

export const serviceSchema = describesDto<ServiceDto>()(
  serviceCardSchema
    .extend({
      category: z.strictObject({ name: z.string(), slug: z.string() }),
      fallback: z.boolean().meta({
        description:
          'True when a text is in the default language because the requested one is missing.',
      }),
    })
    .meta({ id: 'Service' }),
)

export const serviceDetailSchema = describesDto<ServiceDetailDto>()(
  serviceSchema.extend({ description: z.string().nullable() }).meta({ id: 'ServiceDetail' }),
)

export const categorySchema = describesDto<CategoryDto>()(
  z
    .strictObject({
      name: z.string(),
      slug: z.string(),
      description: z.string().nullable(),
      services: z.array(serviceCardSchema),
      fallback: z.boolean().meta({
        description:
          'True when a text is in the default language because the requested one is missing.',
      }),
    })
    .meta({ id: 'ServiceCategory' }),
)

export const catalogPaths: ZodOpenApiPathsObject = {
  '/service-categories': {
    get: {
      operationId: 'listServiceCategories',
      tags: ['Catalog'],
      summary: 'Active categories with their active services and prices',
      description: `At most 100 categories and 100 services per category. ${CACHE_NOTE}`,
      requestParams: { query: langQuery },
      responses: {
        '200': jsonResponse(
          'Categories in display order',
          localizedDataOf(z.array(categorySchema)),
        ),
        ...errorResponses(429),
      },
    },
  },
  '/services': {
    get: {
      operationId: 'listServices',
      tags: ['Catalog'],
      summary: 'Active services of active categories',
      description: CACHE_NOTE,
      requestParams: { query: servicesQuery.extend(langQuery.shape) },
      responses: {
        '200': jsonResponse('A page of services', localizedPagedOf(serviceSchema)),
        ...errorResponses(400, 429),
      },
    },
  },
  '/services/{slug}': {
    get: {
      operationId: 'getService',
      tags: ['Catalog'],
      summary: 'One service with its active prices',
      description: CACHE_NOTE,
      requestParams: { path: serviceSlugParams, query: langQuery },
      responses: {
        '200': jsonResponse('The service', localizedDataOf(serviceDetailSchema)),
        ...errorResponses(400, 404, 429),
      },
    },
  },
}
