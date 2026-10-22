import { readFileSync } from 'node:fs'
import { Validator } from '@seriousme/openapi-schema-validator'
import { describe, expect, it } from 'vitest'
import { buildDocument, mergePaths, renderDocument } from './document.js'

const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const

interface Operation {
  operationId?: string
  tags?: string[]
  summary?: string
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

  it('never leaks internal columns into a response schema', () => {
    const text = renderDocument()

    for (const field of [
      'ipHash',
      'userAgent',
      'passwordHash',
      'tokenHash',
      'handledById',
      'sortOrder',
    ]) {
      expect(text.includes(`"${field}"`), field).toBe(false)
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
