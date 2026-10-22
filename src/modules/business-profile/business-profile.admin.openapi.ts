import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import {
  SESSION_SECURITY,
  adminDescription,
  adminErrors,
  dataOf,
  describesDto,
  jsonResponse,
  nullableMedia,
  DELETE_TRANSLATION_NOTE,
  NO_CONTENT,
  TRANSLATIONS_NOTE,
  translationsOf,
} from '../../openapi/common.js'
import type { BusinessProfileAdminDto } from './business-profile.admin.mapper.js'
import {
  createUpdateBusinessProfileBody,
  translationParams,
} from './business-profile.admin.schema.js'

export const businessProfileAdminSchema = describesDto<BusinessProfileAdminDto>()(
  z
    .strictObject({
      name: z.string(),
      legalName: z.string().nullable(),
      translations: translationsOf(
        z.strictObject({
          tagline: z.string().nullable(),
          about: z.string().nullable(),
          whatsappGreeting: z.string().nullable(),
          metaTitle: z.string().nullable(),
          metaDescription: z.string().nullable(),
        }),
      ),
      whatsappNumber: z.string(),
      phone: z.string().nullable(),
      email: z.string().nullable(),
      instagramUrl: z.string().nullable(),
      tiktokUrl: z.string().nullable(),
      facebookUrl: z.string().nullable(),
      googleBusinessUrl: z.string().nullable(),
      foundedYear: z.int().nullable(),
      timezone: z.string(),
      logoId: z.uuid().nullable(),
      ogImageId: z.uuid().nullable(),
      logo: nullableMedia,
      ogImage: nullableMedia,
      updatedAt: z.iso.datetime(),
    })
    .meta({ id: 'BusinessProfileAdmin' }),
)

const OWNER = ['OWNER'] as const

export const businessProfileAdminPaths: ZodOpenApiPathsObject = {
  '/admin/site': {
    get: {
      operationId: 'getBusinessProfile',
      tags: ['Business profile'],
      summary: 'The business profile as edited by the owner',
      description: adminDescription(OWNER, {
        write: false,
        extra: 'Answers 404 until the profile has been created with PATCH.',
      }),
      security: SESSION_SECURITY,
      responses: {
        '200': jsonResponse('The profile', dataOf(businessProfileAdminSchema)),
        ...adminErrors(404),
      },
    },
    patch: {
      operationId: 'updateBusinessProfile',
      tags: ['Business profile'],
      summary: 'Change the business profile (creates it when missing)',
      description: adminDescription(OWNER, {
        write: true,
        extra:
          'Send only the fields to change; `null` or an empty string clears an optional field. ' +
          'Creating the profile needs `name` and `whatsappNumber`; neither can be cleared. Social links ' +
          'must be https URLs on the platform’s own domains. `logoId` and `ogImageId` must be existing ' +
          'media (400 on the field otherwise). Texts that depend on the language (tagline, about, ' +
          'WhatsApp greeting, SEO title and description) go in `translations`; creating the profile ' +
          `also needs the default language there. ${TRANSLATIONS_NOTE}`,
      }),
      security: SESSION_SECURITY,
      requestBody: {
        content: {
          'application/json': { schema: createUpdateBusinessProfileBody(() => new Date()) },
        },
      },
      responses: {
        '200': jsonResponse('The profile after the change', dataOf(businessProfileAdminSchema)),
        ...adminErrors(400, 413),
      },
    },
  },
  '/admin/site/translations/{locale}': {
    delete: {
      operationId: 'deleteBusinessProfileTranslation',
      tags: ['Business profile'],
      summary: 'Delete one language of the business profile',
      description: adminDescription(OWNER, { write: true, extra: DELETE_TRANSLATION_NOTE }),
      security: SESSION_SECURITY,
      requestParams: { path: translationParams },
      responses: { '204': NO_CONTENT, ...adminErrors(400, 404) },
    },
  },
}
