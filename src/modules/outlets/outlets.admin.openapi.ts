import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { reorderBody } from '../../core/utils/reorder.js'
import {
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
} from '../../openapi/common.js'
import type {
  OutletAdminDetailDto,
  OutletAdminDto,
  ServiceAreaAdminDto,
} from './outlets.admin.mapper.js'
import {
  createOutletBody,
  createServiceAreaBody,
  idParams,
  listOutletsQuery,
  operatingHoursBody,
  serviceAreaParams,
  updateOutletBody,
  updateServiceAreaBody,
} from './outlets.admin.schema.js'

export const outletAdminSchema = describesDto<OutletAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      name: z.string(),
      slug: z.string(),
      addressLine: z.string(),
      village: z.string().nullable(),
      district: z.string(),
      city: z.string(),
      province: z.string(),
      postalCode: z.string().nullable(),
      latitude: z.number(),
      longitude: z.number(),
      googlePlaceId: z.string().nullable(),
      googleMapsUrl: z.string().nullable(),
      phone: z.string().nullable(),
      whatsappNumber: z.string().nullable(),
      photoId: z.uuid().nullable(),
      photo: nullableMedia,
      isPrimary: z.boolean(),
      isActive: z.boolean(),
      sortOrder: z.int(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'OutletAdmin' }),
)

export const serviceAreaAdminSchema = describesDto<ServiceAreaAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      outletId: z.uuid(),
      name: z.string(),
      deliveryFee: z.int().meta({ description: 'Integer Rupiah; 0 means free.' }),
      freeDeliveryMinOrder: z.int().nullable(),
      isActive: z.boolean(),
      sortOrder: z.int(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'ServiceAreaAdmin' }),
)

export const outletAdminDetailSchema = describesDto<OutletAdminDetailDto>()(
  outletAdminSchema
    .extend({
      operatingHours: z.array(
        z.strictObject({
          dayOfWeek: z.int().min(1).max(7),
          isClosed: z.boolean(),
          opensAt: z.string().nullable(),
          closesAt: z.string().nullable(),
        }),
      ),
      serviceAreas: z.array(serviceAreaAdminSchema),
    })
    .meta({ id: 'OutletAdminDetail' }),
)

const OWNER = ['OWNER'] as const
const STAFF = ['OWNER', 'EDITOR'] as const
const COORDINATE_WARNING =
  'Coordinates outside Indonesia are saved and reported in `meta.warnings` (they may be swapped).'
const REORDER_NOTE =
  'Send the ids in their new order (1 to 100 unique ids that all exist); they are numbered 1…n in one ' +
  'step. An unknown id is a 400 and nothing changes.'

export const outletsAdminPaths: ZodOpenApiPathsObject = {
  '/admin/outlets': {
    get: {
      operationId: 'listOutletsAdmin',
      tags: ['Outlets (admin)'],
      summary: 'List outlets, active or not',
      description: adminDescription(OWNER, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { query: listOutletsQuery },
      responses: {
        '200': jsonResponse('A page of outlets', pagedOf(outletAdminSchema)),
        ...adminErrors(400),
      },
    },
    post: {
      operationId: 'createOutlet',
      tags: ['Outlets (admin)'],
      summary: 'Create an outlet',
      description: adminDescription(OWNER, {
        write: true,
        extra:
          'The slug is generated from the name and made unique (`-2`, `-3`); a supplied slug that is ' +
          'taken is 409. The first active outlet becomes the primary one. ' +
          COORDINATE_WARNING,
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: createOutletBody } } },
      responses: {
        '201': jsonResponse('The new outlet', dataWithWarnings(outletAdminSchema)),
        ...adminErrors(400, 409, 413),
      },
    },
  },
  '/admin/outlets/reorder': {
    patch: {
      operationId: 'reorderOutlets',
      tags: ['Outlets (admin)'],
      summary: 'Change the display order of outlets',
      description: adminDescription(OWNER, { write: true, extra: REORDER_NOTE }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: reorderBody } } },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 413) },
    },
  },
  '/admin/outlets/{id}': {
    get: {
      operationId: 'getOutletAdmin',
      tags: ['Outlets (admin)'],
      summary: 'One outlet with its hours and service areas',
      description: adminDescription(OWNER, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The outlet', dataOf(outletAdminDetailSchema)),
        ...adminErrors(400, 404),
      },
    },
    patch: {
      operationId: 'updateOutlet',
      tags: ['Outlets (admin)'],
      summary: 'Change an outlet',
      description: adminDescription(OWNER, {
        write: true,
        extra:
          'The primary flag changes only through set-primary, and the primary outlet cannot be ' +
          'deactivated (409). ' +
          COORDINATE_WARNING,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: updateOutletBody } } },
      responses: {
        '200': jsonResponse('The updated outlet', dataWithWarnings(outletAdminSchema)),
        ...adminErrors(400, 404, 409, 413),
      },
    },
    delete: {
      operationId: 'deleteOutlet',
      tags: ['Outlets (admin)'],
      summary: 'Delete an outlet',
      description: adminDescription(OWNER, {
        write: true,
        extra:
          'Its hours and service areas go with it; inquiries keep their rows with the outlet cleared. ' +
          'The primary outlet cannot be deleted (409): make another one primary first.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404, 409) },
    },
  },
  '/admin/outlets/{id}/set-primary': {
    post: {
      operationId: 'setPrimaryOutlet',
      tags: ['Outlets (admin)'],
      summary: 'Make this the primary outlet',
      description: adminDescription(OWNER, {
        write: true,
        extra:
          'Moves the flag in one step, so there is never none or two. An inactive outlet cannot be ' +
          'primary (409). Doing it for the current primary changes nothing.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The primary outlet', dataOf(outletAdminSchema)),
        ...adminErrors(400, 404, 409),
      },
    },
  },
  '/admin/outlets/{id}/operating-hours': {
    put: {
      operationId: 'replaceOperatingHours',
      tags: ['Outlets (admin)'],
      summary: 'Replace the weekly opening hours',
      description: adminDescription(OWNER, {
        write: true,
        extra:
          'Exactly seven entries, one per day (1 = Monday … 7 = Sunday). An entry is closed, or open ' +
          'with `opensAt` and `closesAt` as HH:mm; closing must be after opening, and midnight is written ' +
          '23:59. Nothing changes when the body is invalid.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: operatingHoursBody } } },
      responses: {
        '200': jsonResponse('The outlet with its new hours', dataOf(outletAdminDetailSchema)),
        ...adminErrors(400, 404, 413),
      },
    },
  },
  '/admin/outlets/{id}/service-areas': {
    get: {
      operationId: 'listServiceAreas',
      tags: ['Service areas'],
      summary: 'Delivery areas of an outlet, active or not',
      description: adminDescription(STAFF, { write: false }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      responses: {
        '200': jsonResponse('The service areas', dataOf(z.array(serviceAreaAdminSchema))),
        ...adminErrors(400, 404),
      },
    },
    post: {
      operationId: 'createServiceArea',
      tags: ['Service areas'],
      summary: 'Add a delivery area',
      description: adminDescription(STAFF, {
        write: true,
        extra: 'The name must be unique within the outlet (409). Fees are integer Rupiah from 0.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: createServiceAreaBody } } },
      responses: {
        '201': jsonResponse('The new area', dataOf(serviceAreaAdminSchema)),
        ...adminErrors(400, 404, 409, 413),
      },
    },
  },
  '/admin/outlets/{id}/service-areas/reorder': {
    patch: {
      operationId: 'reorderServiceAreas',
      tags: ['Service areas'],
      summary: 'Change the display order of the areas of an outlet',
      description: adminDescription(STAFF, {
        write: true,
        extra: `${REORDER_NOTE} Every id must be an area of this outlet.`,
      }),
      security: SESSION_SECURITY,
      requestParams: { path: idParams },
      requestBody: { content: { 'application/json': { schema: reorderBody } } },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404, 413) },
    },
  },
  '/admin/service-areas/{id}': {
    patch: {
      operationId: 'updateServiceArea',
      tags: ['Service areas'],
      summary: 'Change a delivery area',
      description: adminDescription(STAFF, { write: true }),
      security: SESSION_SECURITY,
      requestParams: { path: serviceAreaParams },
      requestBody: { content: { 'application/json': { schema: updateServiceAreaBody } } },
      responses: {
        '200': jsonResponse('The updated area', dataOf(serviceAreaAdminSchema)),
        ...adminErrors(400, 404, 409, 413),
      },
    },
    delete: {
      operationId: 'deleteServiceArea',
      tags: ['Service areas'],
      summary: 'Delete a delivery area',
      description: adminDescription(STAFF, { write: true }),
      security: SESSION_SECURITY,
      requestParams: { path: serviceAreaParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
}
