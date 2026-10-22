import { readFileSync } from 'node:fs'
import { Validator } from '@seriousme/openapi-schema-validator'
import { describe, expect, it } from 'vitest'
import { buildDocument, mergePaths, renderDocument } from './document.js'

const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const

interface Operation {
  operationId?: string
  tags?: string[]
  summary?: string
  description?: string
  security?: Record<string, string[]>[]
  parameters?: { in: string; name: string; required?: boolean }[]
  responses?: Record<string, unknown>
}

function operations() {
  const document = buildDocument()
  const found: { method: string; path: string; operation: Operation }[] = []
  for (const [path, item] of Object.entries(document.paths ?? {})) {
    for (const method of METHODS) {
      const operation = (item as Record<string, Operation | undefined>)[method]
      if (operation !== undefined) found.push({ method, path, operation })
    }
  }
  return found
}

describe('the generated document', () => {
  it('is a valid OpenAPI 3.1 document', async () => {
    const validator = new Validator()

    const result = await validator.validate(JSON.parse(renderDocument()) as Record<string, unknown>)

    expect(result.valid, JSON.stringify(result, null, 2)).toBe(true)
    expect(validator.version).toBe('3.1')
  })

  it('matches docs/openapi.json (run "npm run docs:openapi" after changing an operation)', () => {
    const committed = readFileSync(new URL('../../docs/openapi.json', import.meta.url), 'utf8')

    expect(committed === renderDocument()).toBe(true)
  })

  it('gives every operation a unique id, a tag, a summary, and an error response', () => {
    const found = operations()
    const ids = found.map(({ operation }) => operation.operationId)

    expect(found.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    for (const { method, path, operation } of found) {
      const label = `${method.toUpperCase()} ${path}`
      expect(operation.operationId, label).toBeTruthy()
      expect(operation.tags?.length, label).toBeGreaterThan(0)
      expect(operation.summary, label).toBeTruthy()
      expect(operation.responses?.['500'], label).toBeDefined()
    }
  })

  it('only uses tags and security schemes that are declared', () => {
    const document = buildDocument()
    const tags = new Set((document.tags ?? []).map((tag) => tag.name))
    const schemes = new Set(Object.keys(document.components?.securitySchemes ?? {}))

    for (const { method, path, operation } of operations()) {
      for (const tag of operation.tags ?? [])
        expect(tags.has(tag), `${method} ${path}: ${tag}`).toBe(true)
      for (const requirement of operation.security ?? []) {
        for (const name of Object.keys(requirement)) {
          expect(schemes.has(name), `${method} ${path}: ${name}`).toBe(true)
        }
      }
    }
  })

  it('declares every {parameter} of a path as a required path parameter', () => {
    for (const { method, path, operation } of operations()) {
      const names = [...path.matchAll(/\{(\w+)\}/g)].map((match) => match[1])
      const declared = (operation.parameters ?? [])
        .filter((p) => p.in === 'path')
        .map((p) => p.name)

      expect(declared.sort(), `${method} ${path}`).toEqual(names.sort())
    }
  })

  it('describes the success envelope and the shared error envelope', () => {
    const document = buildDocument()
    const schemas = document.components?.schemas ?? {}

    expect(Object.keys(schemas)).toEqual(
      expect.arrayContaining(['ErrorResponse', 'PageMeta', 'Media']),
    )
  })

  it('never leaks secrets or internal columns into any schema', () => {
    const text = renderDocument()

    for (const field of ['ipHash', 'userAgent', 'passwordHash', 'tokenHash', 'handledById']) {
      expect(text.includes(`"${field}"`), field).toBe(false)
    }
  })

  it('keeps editorial columns out of the public schemas (admin schemas may show them)', () => {
    const schemas = buildDocument().components?.schemas ?? {}
    const publicSchemas = [
      'BusinessProfile',
      'Outlet',
      'OutletDetail',
      'ServiceCategory',
      'ServiceCard',
      'Service',
      'ServiceDetail',
      'Price',
      'Testimonial',
      'GalleryItem',
      'Faq',
      'Promotion',
      'SiteBundle',
    ]

    for (const name of publicSchemas) {
      const text = JSON.stringify(schemas[name])
      for (const field of [
        'sortOrder',
        'isActive',
        'isPublished',
        'status',
        'createdAt',
        'updatedAt',
      ]) {
        expect(text.includes(`"${field}"`), `${name}.${field}`).toBe(false)
      }
    }
  })
})

describe('the admin operations', () => {
  const PUBLIC_ADMIN_PATHS = ['/admin/auth/login', '/admin/auth/logout']
  const admin = () =>
    operations().filter(
      ({ path }) => path.startsWith('/admin/') && !PUBLIC_ADMIN_PATHS.includes(path),
    )
  const isWrite = (method: string) => method !== 'get'

  it('exist for every admin module', () => {
    const tags = new Set(admin().flatMap(({ operation }) => operation.tags ?? []))

    expect(tags).toEqual(
      new Set([
        'Auth',
        'Business profile',
        'Outlets (admin)',
        'Service areas',
        'Catalog (admin)',
        'Testimonials (admin)',
        'Gallery (admin)',
        'FAQs (admin)',
        'Promotions (admin)',
        'Inquiries (admin)',
        'Media',
        'Admin users',
        'Audit log',
      ]),
    )
  })

  it('require the session cookie and answer 401 and 403', () => {
    for (const { method, path, operation } of admin()) {
      const label = `${method.toUpperCase()} ${path}`
      expect(operation.security, label).toEqual([{ sessionCookie: [] }])
      expect(operation.responses?.['401'], label).toBeDefined()
      // "who am I" has no role or Origin rule, so nothing can be forbidden there.
      if (path !== '/admin/auth/me') expect(operation.responses?.['403'], label).toBeDefined()
    }
  })

  it('state their roles, and the Origin rule on every write', () => {
    for (const { method, path, operation } of admin()) {
      const label = `${method.toUpperCase()} ${path}`
      const description = operation.description ?? ''
      if (path === '/admin/auth/me' || path === '/admin/auth/password') continue
      expect(description, label).toMatch(/^Roles?: (OWNER and EDITOR\.|OWNER only\.)/)
      if (isWrite(method)) expect(description, label).toContain('Origin')
    }
  })

  it('document 404 wherever a path has an {id}, and 409 or 400 for writes with a body', () => {
    for (const { method, path, operation } of admin()) {
      const label = `${method.toUpperCase()} ${path}`
      const responses = Object.keys(operation.responses ?? {})
      if (path.includes('{id}') && !path.endsWith('/reorder'))
        expect(responses, label).toContain('404')
      if (['post', 'put', 'patch'].includes(method) && !path.endsWith('/sign')) {
        expect(responses, label).toContain('400')
      }
    }
  })

  it('give the OWNER-only areas to the right operations', () => {
    const ownerOnly = (path: string, method: string) =>
      operations().find((op) => op.path === path && op.method === method)?.operation.description ??
      ''

    expect(ownerOnly('/admin/admin-users', 'get')).toMatch(/^Role: OWNER only\./)
    expect(ownerOnly('/admin/audit-logs', 'get')).toMatch(/^Role: OWNER only\./)
    expect(ownerOnly('/admin/site', 'patch')).toMatch(/^Role: OWNER only\./)
    expect(ownerOnly('/admin/outlets', 'post')).toMatch(/^Role: OWNER only\./)
    expect(ownerOnly('/admin/inquiries/{id}', 'delete')).toMatch(/^Role: OWNER only\./)
    expect(ownerOnly('/admin/service-areas/{id}', 'patch')).toMatch(/^Roles: OWNER and EDITOR\./)
    expect(ownerOnly('/admin/services', 'post')).toMatch(/^Roles: OWNER and EDITOR\./)
  })

  it('declare meta.warnings on the operations that can answer them', () => {
    const text = renderDocument()

    expect(text).toContain('WarningsMeta')
    for (const id of [
      'createOutlet',
      'updateOutlet',
      'createService',
      'updateService',
      'createPrice',
      'updatePrice',
      'createPromotion',
      'updatePromotion',
    ]) {
      const found = operations().find(({ operation }) => operation.operationId === id)
      expect(JSON.stringify(found?.operation.responses), id).toContain('WarningsMeta')
    }
  })
})

describe('mergePaths', () => {
  it('combines different methods of one path', () => {
    const merged = mergePaths(
      { '/a': { get: { responses: {} } } },
      { '/a': { post: { responses: {} } }, '/b': { get: { responses: {} } } },
    )

    expect(Object.keys(merged)).toEqual(['/a', '/b'])
    expect(Object.keys(merged['/a'] ?? {}).sort()).toEqual(['get', 'post'])
  })

  it('refuses a path and method that is defined twice', () => {
    expect(() =>
      mergePaths({ '/a': { get: { responses: {} } } }, { '/a': { get: { responses: {} } } }),
    ).toThrowError('GET /a is defined twice')
  })
})
