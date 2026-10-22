import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Conventions from spec §9.1 that Prisma itself does not enforce.
const SCHEMA_DIR = join(import.meta.dirname, 'schema')
const NON_MODEL_FILES = new Set(['schema.prisma', 'enums.prisma'])

const modelFiles = readdirSync(SCHEMA_DIR)
  .filter((file) => file.endsWith('.prisma') && !NON_MODEL_FILES.has(file))
  .map((file) => ({ file, source: readFileSync(join(SCHEMA_DIR, file), 'utf8') }))

const kebabCase = (name: string): string =>
  name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

function relationFields(source: string): { relation: string; fields: string[] }[] {
  return [...source.matchAll(/@relation\([^)]*\)/g)]
    .map((match) => match[0])
    .filter((relation) => relation.includes('fields:'))
    .map((relation) => ({
      relation,
      fields: (/fields:\s*\[([^\]]+)\]/.exec(relation)?.[1] ?? '').split(',').map((f) => f.trim()),
    }))
}

/** Columns that lead an @@index/@@unique (Postgres can use these for FK lookups). */
function leadingIndexColumns(source: string): Set<string> {
  const leading = new Set<string>()
  for (const match of source.matchAll(/@@(?:index|unique)\(\[([^\]]+)\]/g)) {
    const first = match[1]?.split(',')[0]?.trim()
    if (first !== undefined) leading.add(first)
  }
  return leading
}

describe('prisma schema conventions', () => {
  it('has the 18 models, one per file', () => {
    expect(modelFiles).toHaveLength(18)
    for (const { file, source } of modelFiles) {
      expect(source.match(/^model\s/gm), file).toHaveLength(1)
    }
  })

  it.each(modelFiles)(
    '$file: kebab-case file name matches the PascalCase model',
    ({ file, source }) => {
      const name = /^model\s+(\w+)/m.exec(source)?.[1] ?? ''

      expect(`${kebabCase(name)}.prisma`).toBe(file)
    },
  )

  it.each(modelFiles)('$file: table name is snake_case via @@map', ({ source }) => {
    const table = /@@map\("([^"]+)"\)/.exec(source)?.[1]

    expect(table).toMatch(/^[a-z]+(_[a-z]+)*$/)
  })

  it.each(modelFiles)('$file: every relation has an explicit onDelete', ({ source }) => {
    for (const { relation } of relationFields(source)) {
      expect(relation).toMatch(/onDelete:\s*(Cascade|Restrict|SetNull)/)
    }
  })

  it.each(modelFiles)('$file: every foreign key column is indexed', ({ source }) => {
    const leading = leadingIndexColumns(source)
    for (const { fields } of relationFields(source)) {
      for (const field of fields) {
        expect(leading.has(field), `${field} has no leading index`).toBe(true)
      }
    }
  })

  it.each(modelFiles)(
    '$file: uses UUIDv7 ids except the BusinessProfile singleton and the rate-limit counter',
    ({ source }) => {
      const model = /^model\s+(\w+)/m.exec(source)?.[1]
      // The rate-limit counter is keyed by its natural key (limiter, client, and window).
      const expected =
        model === 'BusinessProfile'
          ? '@id @default(1)'
          : model === 'RateLimitCounter'
            ? 'key       String   @id'
            : '@id @default(uuid(7)) @db.Uuid'

      expect(source).toContain(expected)
    },
  )
})
