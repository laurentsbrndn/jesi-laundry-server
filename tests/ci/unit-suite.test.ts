import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const ROOT = new URL('../../', import.meta.url)

/** Every test file outside tests/integration, relative to the repository root. */
function unitTestFiles(): string[] {
  const files: string[] = []
  for (const directory of ['src', 'tests', 'prisma']) {
    for (const entry of readdirSync(new URL(`${directory}/`, ROOT), { recursive: true })) {
      const path = `${directory}/${String(entry)}`.replaceAll('\\', '/')
      if (path.endsWith('.test.ts') && !path.startsWith('tests/integration/')) files.push(path)
    }
  }
  return files
}

/** CI runs `npm run test:unit` without any database, so everything it runs must work without one. */
describe('the unit suite (npm run test:unit, which CI runs)', () => {
  const scripts = (
    JSON.parse(readFileSync(new URL('package.json', ROOT), 'utf8')) as {
      scripts: Record<string, string>
    }
  ).scripts

  it('excludes tests/integration and is a different command from npm test', () => {
    expect(scripts['test:unit']).toContain("--exclude 'tests/integration/**'")
    expect(scripts['test']).toBe('vitest run')
  })

  it('contains no test that needs the database', () => {
    const own = 'tests/ci/unit-suite.test.ts'
    const offenders = unitTestFiles()
      .filter((path) => path !== own)
      .filter((path) =>
        /helpers\/db\b|hasTestDatabase|createTestPrisma|\bresetDatabase\(/.test(
          readFileSync(new URL(path, ROOT), 'utf8'),
        ),
      )

    expect(offenders, 'move these to tests/integration, or make them database-free').toEqual([])
  })

  it('finds the test files it is supposed to scan', () => {
    expect(unitTestFiles().length).toBeGreaterThan(50)
  })
})
