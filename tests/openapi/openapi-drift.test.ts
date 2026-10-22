import { describe, expect, it } from 'vitest'
import { buildDocument } from '../../src/openapi/document.js'
import { createTestApp } from '../helpers/app.js'
import { listRoutes, normalizePath } from '../helpers/routes.js'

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

  it('documents every route of the app', () => {
    const undocumented = routes.filter((route) => !documented.includes(route))

    expect(
      undocumented,
      'routed but not documented: add an operation to its module openapi file',
    ).toEqual([])
  })

  it('finds the routes of every mounted router, admin ones included', () => {
    expect(routes.filter((route) => route.includes('/api/v1/admin/')).length).toBeGreaterThan(70)
    expect([...routes].sort()).toEqual([...documented].sort())
  })
})
