import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { reorderBody } from '../../core/utils/reorder.js'
import {
  DELETE_TRANSLATION_NOTE,
  NO_CONTENT,
  SESSION_SECURITY,
  adminDescription,
  adminErrors,
  dataOf,
  dataWithWarnings,
  describesDto,
  jsonResponse,
  nullableMedia,
  pagedOf,
  TRANSLATIONS_NOTE,
  translationsOf,
} from '../../openapi/common.js'
import type {
  CategoryAdminDto,
  PriceAdminDto,
  ServiceAdminDetailDto,
  ServiceAdminDto,
} from './catalog.admin.mapper.js'
import {
  createCategoryBody,
  createPriceBody,
  createServiceBody,
  idParams,
  listCategoriesQuery,
  listServicesQuery,
  reorderServicesBody,
  translationParams,
  updateCategoryBody,
  updatePriceBody,
  updateServiceBody,
} from './catalog.admin.schema.js'

export const categoryAdminSchema = describesDto<CategoryAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      slug: z.string(),
      translations: translationsOf(
        z.strictObject({ name: z.string(), description: z.string().nullable() }),
      ),
      isActive: z.boolean(),
      sortOrder: z.int(),
      serviceCount: z.int().min(0),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'ServiceCategoryAdmin' }),
)

export const priceAdminSchema = describesDto<PriceAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      serviceId: z.uuid(),
      translations: translationsOf(
        z.strictObject({ label: z.string(), note: z.string().nullable() }),
      ),
      unit: z.string().meta({ description: 'KG, ITEM, PAIR, SQUARE_METER, or SET.' }),
      price: z.int().meta({ description: 'Integer Rupiah; 0 means free.' }),
      isStartingPrice: z.boolean(),
      minQuantity: z.number().nullable(),
      turnaroundHours: z.int().nullable(),
      isActive: z.boolean(),
      sortOrder: z.int(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'PriceAdmin' }),
)

export const serviceAdminSchema = describesDto<ServiceAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      categoryId: z.uuid(),
      category: z.strictObject({
        id: z.uuid(),
        name: z.string().meta({ description: 'In the default language.' }),
        slug: z.string(),
        isActive: z.boolean(),
      }),
      slug: z.string(),
      translations: translationsOf(
        z.strictObject({
          name: z.string(),
          summary: z.string(),
          description: z.string().nullable(),
        }),
      ),
      imageId: z.uuid().nullable(),
      image: nullableMedia,
      isFeatured: z.boolean(),
      isActive: z.boolean(),
      sortOrder: z.int(),
      activePriceCount: z.int().min(0),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'ServiceAdmin' }),
)

export const serviceAdminDetailSchema = describesDto<ServiceAdminDetailDto>()(
  serviceAdminSchema
    .extend({ prices: z.array(priceAdminSchema) })
    .meta({ id: 'ServiceAdminDetail' }),
)

const STAFF = ['OWNER', 'EDITOR'] as const
const NO_PRICE_WARNING =
  'An active service without an active price is saved, and `meta.warnings` says so.'
const REORDER_NOTE =
  'Send the ids in their new order (1 to 100 unique ids that all exist); they are numbered 1…n in one ' +
  'step. An unknown id is a 400 and nothing changes.'

export const catalogAdminPaths: ZodOpenApiPathsObject = {
  '/admin/service-categories': {
    get: {
      operationId: 'listServiceCategoriesAdmin',
      tags: ['Catalog (admin)'],
      summary: 'List categories, active or not',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { query: listCategoriesQuery },
      responses: {
        '200': jsonResponse('A page of categories', pagedOf(categoryAdminSchema)),
        ...adminErrors(400),
      },
    },
    post: {
      operationId: 'createServiceCategory',
      tags: ['Catalog (admin)'],
      summary: 'Create a category',
      description: adminDescription(STAFF, {
        write: true,
        extra: `The slug is generated from the default-language name and made unique; a supplied slug that is taken is 409. ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: createCategoryBody } } },
      responses: {
        '201': jsonResponse('The new category', dataOf(categoryAdminSchema)),
        ...adminErrors(400, 409, 413),
      },
    },
  },
  '/admin/service-categories/reorder': {
    patch: {
      operationId: 'reorderServiceCategories',
      tags: ['Catalog (admin)'],
      summary: 'Change the display order of categories',
      description: adminDescription(STAFF, { write: true, extra: REORDER_NOTE }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: reorderBody } } },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 413) },
    },
  },
  '/admin/service-categories/{id}': {
    get: {
      operationId: 'getServiceCategoryAdmin',
      tags: ['Catalog (admin)'],
      summary: 'One category',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The category', dataOf(categoryAdminSchema)),
        ...adminErrors(400, 404),
      },
    },
    patch: {
      operationId: 'updateServiceCategory',
      tags: ['Catalog (admin)'],
      summary: 'Change a category',
      description: adminDescription(STAFF, {
        write: true,
        extra: `Deactivating a category hides its services from the public API without changing them. ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updateCategoryBody } } },
      responses: {
        '200': jsonResponse('The updated category', dataOf(categoryAdminSchema)),
        ...adminErrors(400, 404, 409, 413),
      },
    },
    delete: {
      operationId: 'deleteServiceCategory',
      tags: ['Catalog (admin)'],
      summary: 'Delete a category',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'Refused with 409 while it still has services; `error.details` lists up to 50 of them as ' +
          '`{ type, id, name }`. Deactivate the category instead.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404, 409) },
    },
  },
  '/admin/services': {
    get: {
      operationId: 'listServicesAdmin',
      tags: ['Catalog (admin)'],
      summary: 'List services, active or not',
      description: adminDescription(STAFF, {
        write: false,
        extra: 'Ordered by category, then by service order.',
      }),
      security: SESSION_SECURITY,
      requestParams: { query: listServicesQuery },
      responses: {
        '200': jsonResponse('A page of services', pagedOf(serviceAdminSchema)),
        ...adminErrors(400),
      },
    },
    post: {
      operationId: 'createService',
      tags: ['Catalog (admin)'],
      summary: 'Create a service',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'Prices are added afterwards with POST /admin/services/{id}/prices. The category and the image ' +
          `must exist (400 on the field). ${NO_PRICE_WARNING} ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: createServiceBody } } },
      responses: {
        '201': jsonResponse('The new service', dataWithWarnings(serviceAdminSchema)),
        ...adminErrors(400, 409, 413),
      },
    },
  },
  '/admin/services/reorder': {
    patch: {
      operationId: 'reorderServices',
      tags: ['Catalog (admin)'],
      summary: 'Change the display order of the services of a category',
      description: adminDescription(STAFF, {
        write: true,
        extra: `${REORDER_NOTE} Every id must be a service of the given category.`,
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: reorderServicesBody } } },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404, 413) },
    },
  },
  '/admin/services/{id}': {
    get: {
      operationId: 'getServiceAdmin',
      tags: ['Catalog (admin)'],
      summary: 'One service with all its prices',
      description: adminDescription(STAFF, {
        write: false,
        extra: 'Inactive prices are included.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The service', dataOf(serviceAdminDetailSchema)),
        ...adminErrors(400, 404),
      },
    },
    patch: {
      operationId: 'updateService',
      tags: ['Catalog (admin)'],
      summary: 'Change a service',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'Changing `categoryId` moves it to the end of the new category. ' +
          `${NO_PRICE_WARNING} ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updateServiceBody } } },
      responses: {
        '200': jsonResponse('The updated service', dataWithWarnings(serviceAdminSchema)),
        ...adminErrors(400, 404, 409, 413),
      },
    },
    delete: {
      operationId: 'deleteService',
      tags: ['Catalog (admin)'],
      summary: 'Delete a service',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'Its prices go with it; testimonials and inquiries keep their rows with the service cleared.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
  '/admin/services/{id}/prices': {
    get: {
      operationId: 'listPrices',
      tags: ['Catalog (admin)'],
      summary: 'Prices of a service, active or not',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The prices', dataOf(z.array(priceAdminSchema))),
        ...adminErrors(400, 404),
      },
    },
    post: {
      operationId: 'createPrice',
      tags: ['Catalog (admin)'],
      summary: 'Add a price variant',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'The label must be unique within the service per language, ignoring letter case (409). A price of 0 means ' +
          `free. \`minQuantity\` is above 0; \`turnaroundHours\` is 1 to 8760. ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: createPriceBody } } },
      responses: {
        '201': jsonResponse('The new price', dataWithWarnings(priceAdminSchema)),
        ...adminErrors(400, 404, 409, 413),
      },
    },
  },
  '/admin/services/{id}/prices/reorder': {
    patch: {
      operationId: 'reorderPrices',
      tags: ['Catalog (admin)'],
      summary: 'Change the display order of the prices of a service',
      description: adminDescription(STAFF, {
        write: true,
        extra: `${REORDER_NOTE} Every id must be a price of this service.`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: reorderBody } } },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404, 413) },
    },
  },
  '/admin/service-prices/{id}': {
    patch: {
      operationId: 'updatePrice',
      tags: ['Catalog (admin)'],
      summary: 'Change a price variant',
      description: adminDescription(STAFF, {
        write: true,
        extra: `Deactivating the last active price of an active service is saved with a \`meta.warnings\` entry. ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updatePriceBody } } },
      responses: {
        '200': jsonResponse('The updated price', dataWithWarnings(priceAdminSchema)),
        ...adminErrors(400, 404, 409, 413),
      },
    },
    delete: {
      operationId: 'deletePrice',
      tags: ['Catalog (admin)'],
      summary: 'Delete a price variant',
      description: adminDescription(STAFF, { write: true }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
  '/admin/service-categories/{id}/translations/{locale}': {
    delete: {
      operationId: 'deleteServiceCategoryTranslation',
      tags: ['Catalog (admin)'],
      summary: 'Delete one language of a category',
      description: adminDescription(STAFF, { write: true, extra: DELETE_TRANSLATION_NOTE }),
      security: SESSION_SECURITY,
      requestParams: { path: translationParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
  '/admin/services/{id}/translations/{locale}': {
    delete: {
      operationId: 'deleteServiceTranslation',
      tags: ['Catalog (admin)'],
      summary: 'Delete one language of a service',
      description: adminDescription(STAFF, { write: true, extra: DELETE_TRANSLATION_NOTE }),
      security: SESSION_SECURITY,
      requestParams: { path: translationParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
  '/admin/service-prices/{id}/translations/{locale}': {
    delete: {
      operationId: 'deletePriceTranslation',
      tags: ['Catalog (admin)'],
      summary: 'Delete one language of a price',
      description: adminDescription(STAFF, { write: true, extra: DELETE_TRANSLATION_NOTE }),
      security: SESSION_SECURITY,
      requestParams: { path: translationParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
}
