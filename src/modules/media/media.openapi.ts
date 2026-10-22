import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import type { UploadSignature } from '../../core/media/media-storage.js'
import {
  NO_CONTENT,
  SESSION_SECURITY,
  adminDescription,
  adminErrors,
  dataOf,
  describesDto,
  jsonResponse,
  pagedOf,
} from '../../openapi/common.js'
import type { MediaAdminDto } from './media.admin.mapper.js'
import {
  createRegisterMediaBody,
  listMediaQuery,
  mediaParams,
  updateMediaBody,
} from './media.schema.js'

export const mediaAdminSchema = describesDto<MediaAdminDto>()(
  z
    .strictObject({
      id: z.uuid(),
      publicId: z.string(),
      url: z.string().meta({ format: 'uri' }),
      width: z.int(),
      height: z.int(),
      format: z.string(),
      bytes: z.int(),
      altText: z.string().nullable(),
      usageCount: z.int().min(0).meta({
        description: 'How many records (logo, outlet, service, gallery, …) use this asset.',
      }),
      uploadedBy: z.strictObject({ id: z.uuid(), name: z.string() }).nullable(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'MediaAsset' }),
)

export const uploadSignatureSchema = describesDto<UploadSignature>()(
  z
    .strictObject({
      cloudName: z.string(),
      apiKey: z.string().meta({ description: 'The public Cloudinary API key (never the secret).' }),
      timestamp: z
        .int()
        .meta({ description: 'Unix seconds; the signature is valid for one hour.' }),
      signature: z.string(),
      folder: z.string(),
    })
    .meta({ id: 'UploadSignature' }),
)

const STAFF = ['OWNER', 'EDITOR'] as const

/** The folder only decides which public ids are accepted, so the documented default is enough. */
const registerBody = createRegisterMediaBody('jesi-laundry')

export const mediaPaths: ZodOpenApiPathsObject = {
  '/admin/media': {
    get: {
      operationId: 'listMedia',
      tags: ['Media'],
      summary: 'List uploaded images',
      description: adminDescription(STAFF, {
        write: false,
        extra: 'Newest first; `q` searches the public id and the alt text.',
      }),
      security: SESSION_SECURITY,
      requestParams: { query: listMediaQuery },
      responses: {
        '200': jsonResponse('A page of images', pagedOf(mediaAdminSchema)),
        ...adminErrors(400),
      },
    },
    post: {
      operationId: 'registerMedia',
      tags: ['Media'],
      summary: 'Register an image that was uploaded to Cloudinary',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'Step 3 of the upload: the server asks Cloudinary for the asset and stores what Cloudinary says ' +
          '(URL, size, format), never what the client sends. Only jpg, png, webp, and avif up to 5 MB inside ' +
          'the upload folder are accepted; a file that breaks the rules is deleted from Cloudinary and ' +
          'answers 400 on `publicId`. Registering the same asset twice is 409. Answers 500 when Cloudinary ' +
          'is not configured.',
      }),
      security: SESSION_SECURITY,
      requestBody: { content: { 'application/json': { schema: registerBody } } },
      responses: {
        '201': jsonResponse('The registered image', dataOf(mediaAdminSchema)),
        ...adminErrors(400, 409, 413),
      },
    },
  },
  '/admin/media/sign': {
    post: {
      operationId: 'signMediaUpload',
      tags: ['Media'],
      summary: 'Get a signature for a direct upload to Cloudinary',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'Step 1 of the upload. Step 2 is a multipart POST from the browser to ' +
          '`https://api.cloudinary.com/v1_1/<cloudName>/image/upload` with `file`, `api_key`, `timestamp`, ' +
          '`signature`, and `folder` (exactly the signed values). Answers 500 when Cloudinary is not configured.',
      }),
      security: SESSION_SECURITY,
      responses: {
        '200': jsonResponse('The signed upload parameters', dataOf(uploadSignatureSchema)),
        ...adminErrors(),
      },
    },
  },
  '/admin/media/{id}': {
    patch: {
      operationId: 'updateMediaAltText',
      tags: ['Media'],
      summary: 'Change the alt text',
      description: adminDescription(STAFF, {
        write: true,
        extra: 'An empty string or null clears it.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: mediaParams },
      requestBody: { content: { 'application/json': { schema: updateMediaBody } } },
      responses: {
        '200': jsonResponse('The updated image', dataOf(mediaAdminSchema)),
        ...adminErrors(400, 404, 413),
      },
    },
    delete: {
      operationId: 'deleteMedia',
      tags: ['Media'],
      summary: 'Delete an image',
      description: adminDescription(STAFF, {
        write: true,
        extra:
          'Refused with 409 while a record uses it; `error.details` lists up to 50 users as ' +
          '`{ type, id, name }`. The file on Cloudinary is deleted after the database row.',
      }),
      security: SESSION_SECURITY,
      requestParams: { path: mediaParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404, 409) },
    },
  },
}
