import { createDocument, type ZodOpenApiObject, type ZodOpenApiPathsObject } from 'zod-openapi'
import pkg from '../../package.json' with { type: 'json' }
import { authPaths } from '../modules/auth/auth.openapi.js'
import { catalogPaths } from '../modules/catalog/catalog.openapi.js'
import { faqsPaths } from '../modules/faqs/faqs.openapi.js'
import { galleryPaths } from '../modules/gallery/gallery.openapi.js'
import { healthPaths } from '../modules/health/health.openapi.js'
import { inquiriesPaths } from '../modules/inquiries/inquiries.openapi.js'
import { maintenancePaths } from '../modules/maintenance/maintenance.openapi.js'
import { outletsPaths } from '../modules/outlets/outlets.openapi.js'
import { promotionsPaths } from '../modules/promotions/promotions.openapi.js'
import { testimonialsPaths } from '../modules/testimonials/testimonials.openapi.js'
import { sitePaths } from './site.js'

/** Every module contributes its own paths; a path and method defined twice is a mistake. */
export function mergePaths(...parts: ZodOpenApiPathsObject[]): ZodOpenApiPathsObject {
  const merged: ZodOpenApiPathsObject = {}
  for (const part of parts) {
    for (const [path, item] of Object.entries(part)) {
      const existing = merged[path] ?? {}
      for (const method of Object.keys(item)) {
        if (method in existing)
          throw new Error(`OpenAPI: ${method.toUpperCase()} ${path} is defined twice`)
      }
      merged[path] = { ...existing, ...item }
    }
  }
  return merged
}

const DESCRIPTION = `REST API of the Jesi Laundry company-profile website.

**Base URL.** Every path below is relative to a server URL that already ends in \`/api/v1\`.

**Envelope.** A success is \`{ "data": … }\`; a paginated list also has \`"meta": { page, pageSize, total, totalPages }\`; an error is \`{ "error": { code, message, details?, requestId } }\`. Money is an integer number of Rupiah; times are ISO 8601 in UTC unless a field says otherwise.

**Public API** (no sign-in). Rate limited to 300 requests per minute per visitor, and CDN-cacheable for 60 seconds.

**Admin API** (\`/admin/…\`). Sign in with \`POST /admin/auth/login\`; the session lives in an HttpOnly cookie. Every state-changing admin request must carry an \`Origin\` header listed in \`CORS_ORIGINS\`, otherwise it is refused with 403. Roles: OWNER can do everything; EDITOR manages content and inquiries.

**Internal** (\`/internal/…\`) routes are for Vercel Cron and use a bearer secret.`

export function buildDocument() {
  const definition: ZodOpenApiObject = {
    openapi: '3.1.0',
    info: {
      title: 'Jesi Laundry API',
      version: pkg.version,
      description: DESCRIPTION,
      license: { name: 'UNLICENSED' },
    },
    servers: [
      { url: 'http://localhost:3000/api/v1', description: 'Local development (npm run dev:node)' },
      {
        url: 'https://{apiProject}.vercel.app/api/v1',
        description: 'Production (placeholder: replace with the real API host)',
        variables: { apiProject: { default: 'your-api-project' } },
      },
    ],
    tags: [
      { name: 'Health' },
      { name: 'Site' },
      { name: 'Outlets' },
      { name: 'Catalog' },
      { name: 'Testimonials' },
      { name: 'Gallery' },
      { name: 'FAQs' },
      { name: 'Promotions' },
      { name: 'Inquiries' },
      { name: 'Auth' },
      { name: 'Internal' },
    ],
    components: {
      securitySchemes: {
        sessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: 'jl_session',
          description:
            'Admin session cookie set by the login. The name is the default of SESSION_COOKIE_NAME.',
        },
        cronSecret: {
          type: 'http',
          scheme: 'bearer',
          description: 'The CRON_SECRET that Vercel Cron sends to the internal routes.',
        },
      },
    },
    paths: mergePaths(
      healthPaths,
      sitePaths,
      outletsPaths,
      catalogPaths,
      testimonialsPaths,
      galleryPaths,
      faqsPaths,
      promotionsPaths,
      inquiriesPaths,
      authPaths,
      maintenancePaths,
    ),
  }
  return createDocument(definition)
}

/** The exact text of docs/openapi.json (stable key order, trailing newline). */
export function renderDocument(): string {
  return `${JSON.stringify(buildDocument(), null, 2)}\n`
}
