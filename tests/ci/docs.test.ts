import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
const readme = read('README.md')
const ciDocs = read('docs/CI_CD.md')
const envSource = read('src/config/env.ts')
const envExample = read('.env.example')
const scripts = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts

/** The keys of the Zod object in src/config/env.ts (the lines of the form `    NAME: ...`). */
const envKeys = [...envSource.matchAll(/^ {4}([A-Z][A-Z0-9_]+):/gm)].map((match) => match[1] ?? '')

describe('README.md and the other docs match the code', () => {
  it('finds the environment keys it is checking against', () => {
    expect(envKeys.length).toBeGreaterThan(20)
    expect(envKeys).toContain('DATABASE_URL')
    expect(envKeys).toContain('CRON_SECRET')
  })

  it('has a row in the environment table for every key of src/config/env.ts, and for the CLI-only URL', () => {
    const rows = new Set(
      [...readme.matchAll(/^\| `([A-Z][A-Z0-9_]+)`\s*\|/gm)].map((match) => match[1]),
    )

    for (const key of [...envKeys, 'DATABASE_URL_UNPOOLED']) expect(rows.has(key), key).toBe(true)
  })

  it('lists no environment key that the code does not read', () => {
    const rows = [...readme.matchAll(/^\| `([A-Z][A-Z0-9_]+)`\s*\|/gm)].map(
      (match) => match[1] ?? '',
    )
    const known = new Set([...envKeys, 'DATABASE_URL_UNPOOLED'])

    expect(rows.filter((key) => !known.has(key))).toEqual([])
  })

  it('has every environment key in .env.example too', () => {
    const exampleKeys = new Set([...envExample.matchAll(/^([A-Z][A-Z0-9_]+)=/gm)].map((m) => m[1]))

    for (const key of [...envKeys, 'DATABASE_URL_UNPOOLED'])
      expect(exampleKeys.has(key), key).toBe(true)
  })

  it('only mentions npm scripts that exist', () => {
    for (const [name, text] of [
      ['README.md', readme],
      ['docs/CI_CD.md', ciDocs],
    ] as const) {
      const mentioned = [...text.matchAll(/npm run ([a-z][\w:-]*)/g)].map((match) => match[1] ?? '')

      expect(mentioned.length, name).toBeGreaterThan(0)
      for (const script of mentioned)
        expect(scripts[script], `${name}: npm run ${script}`).toBeDefined()
    }
  })

  it('links only to files that exist', () => {
    const targets = [...readme.matchAll(/\]\((docs\/[\w./-]+|\.github\/[\w./-]+)\)/g)].map(
      (m) => m[1] ?? '',
    )

    expect(targets.length).toBeGreaterThan(0)
    for (const target of targets) expect(() => read(target), target).not.toThrow()
  })

  it('documents the safe seed: OWNER only by default, sample content refused in production', () => {
    expect(readme).toContain('npm run db:seed')
    expect(readme).toContain('npm run db:seed:sample')
    expect(scripts['db:seed:sample']).toContain('--sample')
    expect(scripts['db:seed']).not.toContain('--sample')
  })

  it('covers the runbook topics: first deploy, rollback, expand then contract, CRON_SECRET, OWNER recovery', () => {
    for (const heading of [
      '### 9.1 Deploy pertama',
      '### 9.2 Deploy rutin',
      '### 9.3 Rollback',
      'expand lalu contract',
      '### 9.5 Memutar `CRON_SECRET`',
      '### 9.6 Memulihkan akun OWNER',
      '## 10. Checklist go-live',
    ]) {
      expect(readme, heading).toContain(heading)
    }
    expect(readme).toContain('npm run admin:reset-password')
    expect(readme).toMatch(/Periksa host database/)
  })
})
