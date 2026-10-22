import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { RESET_LEVELS } from './reset-levels.js'

const SCHEMA_DIRECTORY = new URL('../../prisma/schema/', import.meta.url)

interface Model {
  name: string
  /** Models that this model points at with `onDelete: Restrict`. */
  restricts: string[]
}

/** Reads the models of the Prisma schema files (one model per file). */
function schemaModels(): Model[] {
  const models: Model[] = []
  for (const file of readdirSync(SCHEMA_DIRECTORY).filter((name) => name.endsWith('.prisma'))) {
    const text = readFileSync(new URL(file, SCHEMA_DIRECTORY), 'utf8')
    for (const block of text.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) {
      const restricts = (block[2] ?? '')
        .split('\n')
        .filter((line) => line.includes('onDelete: Restrict'))
        .map((line) => line.trim().split(/\s+/)[1]?.replace('?', '') ?? '')
      models.push({ name: block[1] ?? '', restricts })
    }
  }
  return models
}

const lowerFirst = (name: string) => `${name.charAt(0).toLowerCase()}${name.slice(1)}`
const levelOf = (accessor: string) =>
  RESET_LEVELS.findIndex((level) => (level as readonly string[]).includes(accessor))

describe('RESET_LEVELS (the order in which the test database is emptied)', () => {
  const models = schemaModels()

  it('reads the schema: there are models to check', () => {
    expect(models.length).toBeGreaterThanOrEqual(15)
    expect(models.some((model) => model.restricts.length > 0)).toBe(true)
  })

  it('lists every model of the Prisma schema, so a new table cannot leak data between tests', () => {
    const listed = RESET_LEVELS.flat().sort()
    const expected = models.map((model) => lowerFirst(model.name)).sort()

    expect(listed).toEqual(expected)
  })

  it('lists each model only once', () => {
    const listed = RESET_LEVELS.flat()

    expect(new Set(listed).size).toBe(listed.length)
  })

  it('empties a table protected by onDelete: Restrict only after the tables that point at it', () => {
    for (const model of models) {
      for (const protectedModel of model.restricts) {
        const label = `${model.name} -> ${protectedModel}`
        const child = levelOf(lowerFirst(model.name))
        const parent = levelOf(lowerFirst(protectedModel))

        expect(child, label).toBeGreaterThanOrEqual(0)
        expect(parent, label).toBeGreaterThan(child)
      }
    }
  })
})
