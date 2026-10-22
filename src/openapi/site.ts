import { z } from 'zod'
import type { ZodOpenApiPathsObject } from 'zod-openapi'
import { businessProfileSchema } from '../modules/business-profile/business-profile.openapi.js'
import { faqSchema } from '../modules/faqs/faqs.openapi.js'
import { outletSchema } from '../modules/outlets/outlets.openapi.js'
import { promotionSchema } from '../modules/promotions/promotions.openapi.js'
import type { SiteBundleDto } from '../modules/site/index.js'
import { serviceSchema } from '../modules/catalog/catalog.openapi.js'
import { testimonialSchema } from '../modules/testimonials/testimonials.openapi.js'
import { langQuery } from '../core/i18n/schema.js'
import {
  CACHE_NOTE,
  describesDto,
  errorResponses,
  jsonResponse,
  localizedDataOf,
} from './common.js'

/** The homepage bundle combines schemas of several modules, so it is defined here, not in a module. */
export const siteBundleSchema = describesDto<SiteBundleDto>()(
  z
    .strictObject({
      businessProfile: businessProfileSchema,
      primaryOutlet: outletSchema.nullable(),
      featuredServices: z.array(serviceSchema),
      featuredTestimonials: z.array(testimonialSchema),
      promotions: z.array(promotionSchema),
      faqs: z.array(faqSchema),
    })
    .meta({ id: 'SiteBundle' }),
)

export const sitePaths: ZodOpenApiPathsObject = {
  '/site': {
    get: {
      operationId: 'getSite',
      tags: ['Site'],
      summary: 'Everything the homepage needs in one request',
      description:
        'Business profile, primary outlet, up to 8 featured services, up to 6 featured testimonials, ' +
        `running promotions, and published FAQs. Answers 404 until the business profile is set up. ${CACHE_NOTE}`,
      requestParams: { query: langQuery },
      responses: {
        '200': jsonResponse('The homepage bundle', localizedDataOf(siteBundleSchema)),
        ...errorResponses(404, 429),
      },
    },
  },
  '/site/structured-data': {
    get: {
      operationId: 'getStructuredData',
      tags: ['Site'],
      summary: 'schema.org JSON-LD for the business',
      description: `A LocalBusiness object to embed in a script tag of type application/ld+json. ${CACHE_NOTE}`,
      requestParams: { query: langQuery },
      responses: {
        '200': jsonResponse(
          'The JSON-LD object',
          localizedDataOf(
            z
              .record(z.string(), z.unknown())
              .meta({ description: 'A schema.org LocalBusiness JSON-LD object.' }),
          ),
        ),
        ...errorResponses(404, 429),
      },
    },
  },
}
