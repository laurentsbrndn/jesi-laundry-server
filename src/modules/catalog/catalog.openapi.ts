import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  CACHE_NOTE,
  dataOf,
  describesDto,
  errorResponses,
  jsonResponse,
  nullableMedia,
  pagedOf,
} from '../../openapi/common.js'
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
    .extend({ category: z.strictObject({ name: z.string(), slug: z.string() }) })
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
      responses: {
        '200': jsonResponse('Categories in display order', dataOf(z.array(categorySchema))),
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
      requestParams: { query: servicesQuery },
      responses: {
        '200': jsonResponse('A page of services', pagedOf(serviceSchema)),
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
      requestParams: { path: serviceSlugParams },
      responses: {
        '200': jsonResponse('The service', dataOf(serviceDetailSchema)),
        ...errorResponses(400, 404, 429),
      },
    },
  },
}
