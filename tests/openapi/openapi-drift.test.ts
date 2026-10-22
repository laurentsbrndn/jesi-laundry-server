import { describe, expect, it } from 'vitest'
import { buildDocument } from '../../src/openapi/document.js'
import { createTestApp } from '../helpers/app.js'
import { listRoutes, normalizePath } from '../helpers/routes.js'

/**
 * TODO(8.3, mandatory): delete this list and the two tests that mention it when the admin
 * endpoints get their OpenAPI operations. Sub-phase 8.2 documents the public API, sign-in, health,
 * and the cron route only; these admin routes exist but are not documented yet. Until then the list
 * keeps the "every route is documented" check meaningful for everything else. Do not add to it: a
 * new route must be documented, not excluded.
 */
const ADMIN_ROUTES_NOT_YET_DOCUMENTED: readonly string[] = [
  'DELETE /api/v1/admin/admin-users/{id}',
  'DELETE /api/v1/admin/faqs/{id}',
  'DELETE /api/v1/admin/gallery/{id}',
  'DELETE /api/v1/admin/inquiries/{id}',
  'DELETE /api/v1/admin/media/{id}',
  'DELETE /api/v1/admin/outlets/{id}',
  'DELETE /api/v1/admin/promotions/{id}',
  'DELETE /api/v1/admin/service-areas/{id}',
  'DELETE /api/v1/admin/service-categories/{id}',
  'DELETE /api/v1/admin/service-prices/{id}',
  'DELETE /api/v1/admin/services/{id}',
  'DELETE /api/v1/admin/testimonials/{id}',
  'GET /api/v1/admin/admin-users',
  'GET /api/v1/admin/admin-users/{id}',
  'GET /api/v1/admin/audit-logs',
  'GET /api/v1/admin/faqs',
  'GET /api/v1/admin/faqs/{id}',
  'GET /api/v1/admin/gallery',
  'GET /api/v1/admin/gallery/{id}',
  'GET /api/v1/admin/inquiries',
  'GET /api/v1/admin/inquiries/{id}',
  'GET /api/v1/admin/media',
  'GET /api/v1/admin/outlets',
  'GET /api/v1/admin/outlets/{id}',
  'GET /api/v1/admin/outlets/{id}/service-areas',
  'GET /api/v1/admin/promotions',
  'GET /api/v1/admin/promotions/{id}',
  'GET /api/v1/admin/service-categories',
  'GET /api/v1/admin/service-categories/{id}',
  'GET /api/v1/admin/services',
  'GET /api/v1/admin/services/{id}',
  'GET /api/v1/admin/services/{id}/prices',
  'GET /api/v1/admin/site',
  'GET /api/v1/admin/testimonials',
  'GET /api/v1/admin/testimonials/{id}',
  'PATCH /api/v1/admin/admin-users/{id}',
  'PATCH /api/v1/admin/faqs/{id}',
  'PATCH /api/v1/admin/faqs/reorder',
  'PATCH /api/v1/admin/gallery/{id}',
  'PATCH /api/v1/admin/gallery/reorder',
  'PATCH /api/v1/admin/inquiries/{id}',
  'PATCH /api/v1/admin/media/{id}',
  'PATCH /api/v1/admin/outlets/{id}',
  'PATCH /api/v1/admin/outlets/{id}/service-areas/reorder',
  'PATCH /api/v1/admin/outlets/reorder',
  'PATCH /api/v1/admin/promotions/{id}',
  'PATCH /api/v1/admin/promotions/reorder',
  'PATCH /api/v1/admin/service-areas/{id}',
  'PATCH /api/v1/admin/service-categories/{id}',
  'PATCH /api/v1/admin/service-categories/reorder',
  'PATCH /api/v1/admin/service-prices/{id}',
  'PATCH /api/v1/admin/services/{id}',
  'PATCH /api/v1/admin/services/{id}/prices/reorder',
  'PATCH /api/v1/admin/services/reorder',
  'PATCH /api/v1/admin/site',
  'PATCH /api/v1/admin/testimonials/{id}',
  'PATCH /api/v1/admin/testimonials/{id}/status',
  'PATCH /api/v1/admin/testimonials/reorder',
  'POST /api/v1/admin/admin-users',
  'POST /api/v1/admin/admin-users/{id}/reset-password',
  'POST /api/v1/admin/faqs',
  'POST /api/v1/admin/gallery',
  'POST /api/v1/admin/media',
  'POST /api/v1/admin/media/sign',
  'POST /api/v1/admin/outlets',
  'POST /api/v1/admin/outlets/{id}/service-areas',
  'POST /api/v1/admin/outlets/{id}/set-primary',
  'POST /api/v1/admin/promotions',
  'POST /api/v1/admin/service-categories',
  'POST /api/v1/admin/services',
  'POST /api/v1/admin/services/{id}/prices',
  'POST /api/v1/admin/testimonials',
  'PUT /api/v1/admin/outlets/{id}/operating-hours',
]

const SERVER_PATH = '/api/v1'

function documentedOperations(): string[] {
  const document = buildDocument()
  const operations: string[] = []
  for (const [path, item] of Object.entries(document.paths ?? {})) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
      if (method in item) operations.push(`${method.toUpperCase()} ${SERVER_PATH}${path}`)
    }
  }
  return operations.sort()
}

function appRoutes(): string[] {
  return listRoutes(createTestApp())
    .map((route) => {
      const [method = '', path = ''] = route.split(' ')
      return `${method} ${normalizePath(path)}`
    })
    .sort()
}

describe('OpenAPI document and the real routes', () => {
  const documented = documentedOperations()
  const routes = appRoutes()

  it('documents only operations that exist in the app', () => {
    const missing = documented.filter((operation) => !routes.includes(operation))

    expect(
      missing,
      'documented but not routed: fix the path/method or remove the operation',
    ).toEqual([])
  })

  it('documents every route of the app, except the admin routes listed as not yet documented', () => {
    const undocumented = routes.filter(
      (route) => !documented.includes(route) && !ADMIN_ROUTES_NOT_YET_DOCUMENTED.includes(route),
    )

    expect(
      undocumented,
      'routed but not documented: add an operation to its module openapi file',
    ).toEqual([])
  })

  it('keeps the exclusion list honest: every entry is a real, still undocumented admin route', () => {
    const stale = ADMIN_ROUTES_NOT_YET_DOCUMENTED.filter((route) => !routes.includes(route))
    const nowDocumented = ADMIN_ROUTES_NOT_YET_DOCUMENTED.filter((route) =>
      documented.includes(route),
    )
    const notAdmin = ADMIN_ROUTES_NOT_YET_DOCUMENTED.filter(
      (route) => !route.includes(`${SERVER_PATH}/admin/`),
    )

    expect(stale, 'no longer routed: remove from the list').toEqual([])
    expect(nowDocumented, 'now documented: remove from the list').toEqual([])
    expect(notAdmin).toEqual([])
  })

  it('finds the routes of every mounted router (91 at the time of writing, at least the public ones)', () => {
    expect(routes.length).toBeGreaterThanOrEqual(
      documented.length + ADMIN_ROUTES_NOT_YET_DOCUMENTED.length,
    )
  })
})
