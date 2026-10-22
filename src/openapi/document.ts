import { createDocument, type ZodOpenApiObject, type ZodOpenApiPathsObject } from 'zod-openapi'
import pkg from '../../package.json' with { type: 'json' }
import { localesPaths } from '../core/i18n/locales.openapi.js'
import { adminUsersPaths } from '../modules/admin-users/admin-users.openapi.js'
import { auditPaths } from '../modules/audit/audit.openapi.js'
import { authPaths } from '../modules/auth/auth.openapi.js'
import { businessProfileAdminPaths } from '../modules/business-profile/business-profile.admin.openapi.js'
import { catalogAdminPaths } from '../modules/catalog/catalog.admin.openapi.js'
import { catalogPaths } from '../modules/catalog/catalog.openapi.js'
import { faqsAdminPaths } from '../modules/faqs/faqs.admin.openapi.js'
import { faqsPaths } from '../modules/faqs/faqs.openapi.js'
import { galleryAdminPaths } from '../modules/gallery/gallery.admin.openapi.js'
import { galleryPaths } from '../modules/gallery/gallery.openapi.js'
import { healthPaths } from '../modules/health/health.openapi.js'
import { inquiriesAdminPaths } from '../modules/inquiries/inquiries.admin.openapi.js'
import { inquiriesPaths } from '../modules/inquiries/inquiries.openapi.js'
import { maintenancePaths } from '../modules/maintenance/maintenance.openapi.js'
import { mediaPaths } from '../modules/media/media.openapi.js'
import { outletsAdminPaths } from '../modules/outlets/outlets.admin.openapi.js'
import { outletsPaths } from '../modules/outlets/outlets.openapi.js'
import { promotionsAdminPaths } from '../modules/promotions/promotions.admin.openapi.js'
import { promotionsPaths } from '../modules/promotions/promotions.openapi.js'
import { testimonialsAdminPaths } from '../modules/testimonials/testimonials.admin.openapi.js'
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

**Admin API** (\`/admin/…\`). Sign in with \`POST /admin/auth/login\`; the session lives in an HttpOnly cookie. Every state-changing admin request must carry an \`Origin\` header listed in \`CORS_ORIGINS\`, otherwise it is refused with 403. Each operation states its roles: OWNER can do everything; EDITOR manages content (catalog, testimonials, gallery, FAQs, promotions, service areas, media) and inquiries, but not the business profile, outlets, admin accounts, the audit log, or deleting an inquiry. Admin lists are paginated (\`page\`, \`pageSize\` up to 100) and include inactive and unpublished items. A create or update can answer with \`meta.warnings\` when it was accepted but needs attention (for example coordinates outside Indonesia, a service without an active price, a promotion that already ended); these are cautions, not errors. Ordering endpoints (\`…/reorder\`) take the ids in their new order and answer 204.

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
      { name: 'Business profile' },
      { name: 'Outlets (admin)' },
      { name: 'Service areas' },
      { name: 'Catalog (admin)' },
      { name: 'Testimonials (admin)' },
      { name: 'Gallery (admin)' },
      { name: 'FAQs (admin)' },
      { name: 'Promotions (admin)' },
      { name: 'Inquiries (admin)' },
      { name: 'Media' },
      { name: 'Admin users' },
      { name: 'Audit log' },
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
      localesPaths,
      catalogPaths,
      testimonialsPaths,
      galleryPaths,
      faqsPaths,
      promotionsPaths,
      inquiriesPaths,
      authPaths,
      businessProfileAdminPaths,
      outletsAdminPaths,
      catalogAdminPaths,
      testimonialsAdminPaths,
      galleryAdminPaths,
      faqsAdminPaths,
      promotionsAdminPaths,
      inquiriesAdminPaths,
      mediaPaths,
      adminUsersPaths,
      auditPaths,
      maintenancePaths,
    ),
  }
  return createDocument(definition)
}

/** The exact text of docs/openapi.json (stable key order, trailing newline). */
export function renderDocument(): string {
  return `${JSON.stringify(buildDocument(), null, 2)}\n`
}
