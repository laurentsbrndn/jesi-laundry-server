import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
const workflow = read('.github/workflows/ci.yml')
const docs = read('docs/CI_CD.md')

/** The text of one job: from its header line to the next job header (or the end). */
function job(name: string): string {
  const start = workflow.indexOf(`\n  ${name}:\n`)
  expect(start, `job ${name}`).toBeGreaterThan(-1)
  const rest = workflow.slice(start + 1)
  const next = rest.slice(1).search(/\n {2}[a-z][\w-]*:\n/)
  return next === -1 ? rest : rest.slice(0, next + 1)
}

/**
 * The workflow cannot be run here, so these tests pin the properties that matter for safety. They
 * read the YAML as text (a YAML parser would be a new dependency).
 */
describe('.github/workflows/ci.yml', () => {
  const verify = job('verify')
  const migrate = job('migrate-production')

  it('can read the repository and nothing else', () => {
    expect(workflow).toMatch(/\npermissions:\n {2}contents: read\n/)
    expect(workflow).not.toMatch(/contents: write|pull-requests: write|id-token: write/)
  })

  it('runs on pushes and pull requests to main, and by hand, never on pull_request_target', () => {
    expect(workflow).toMatch(/push:\n {4}branches: \[main\]/)
    expect(workflow).toMatch(/pull_request:\n {4}branches: \[main\]/)
    expect(workflow).toContain('workflow_dispatch:')
    expect(workflow).not.toContain('pull_request_target')
  })

  describe('job verify (no database, no secrets)', () => {
    it('runs lint, typecheck, the OpenAPI check, and the unit tests, in that order', () => {
      const order = [
        'npm run lint',
        'npm run typecheck',
        'npm run docs:openapi:check',
        'npm run test:unit',
      ]
      const positions = order.map((command) => verify.indexOf(`run: ${command}`))

      expect(positions.every((position) => position > -1)).toBe(true)
      expect([...positions].sort((a, b) => a - b)).toEqual(positions)
    })

    it('uses no secret and no database setting at all', () => {
      expect(verify).not.toContain('secrets.')
      expect(verify).not.toMatch(/DATABASE_URL/)
      expect(verify).not.toMatch(/\n {4}env:/)
      expect(verify).not.toContain('concurrency:')
    })

    it('never runs the integration tests: only the database-free unit suite', () => {
      expect(verify).not.toMatch(/run: npm test\s*$/m)
      expect(verify).not.toMatch(/run: npx vitest/)
    })

    it('has a time limit', () => {
      expect(verify).toMatch(/timeout-minutes: \d+/)
    })
  })

  describe('job migrate-production', () => {
    it('runs only by hand, on main, after the checks, with a typed confirmation', () => {
      expect(migrate).toContain('needs: verify')
      expect(migrate).toContain("github.event_name == 'workflow_dispatch'")
      expect(migrate).toContain('inputs.migrate_production == true')
      expect(migrate).toContain("inputs.confirm == 'migrate-production'")
      expect(migrate).toContain("github.ref == 'refs/heads/main'")
      expect(workflow).toMatch(/migrate_production:[\s\S]*?type: boolean\n\s+default: false/)
    })

    it('is the only place that applies migrations, and nothing automatic reaches it', () => {
      expect(workflow.match(/prisma migrate deploy/g)).toHaveLength(1)
      expect(workflow.indexOf('prisma migrate deploy')).toBeGreaterThan(
        workflow.indexOf('migrate-production:'),
      )
      expect(verify).not.toContain('prisma migrate')
    })

    it('serializes production migrations', () => {
      expect(migrate).toMatch(
        /concurrency:\n {6}group: production-migrations\n {6}cancel-in-progress: false/,
      )
    })

    it('uses the production secret only in its own two Prisma steps', () => {
      expect(workflow.match(/secrets\./g)).toHaveLength(2)
      expect(migrate.match(/secrets\.PRODUCTION_DATABASE_URL_UNPOOLED/g)).toHaveLength(2)
    })
  })

  it('pins every action to an exact version, the runner image, and the Node version file', () => {
    const uses = [...workflow.matchAll(/uses: (\S+)/g)].map((match) => match[1] ?? '')

    expect(uses.length).toBeGreaterThan(0)
    for (const reference of uses) expect(reference, reference).toMatch(/@v\d+\.\d+\.\d+$/)
    expect(workflow).not.toContain('ubuntu-latest')
    expect(workflow).toContain('node-version-file: .nvmrc')
  })

  it('does not persist the checkout credentials or print secrets', () => {
    expect(workflow.match(/persist-credentials: false/g)).toHaveLength(2)
    expect(workflow).not.toMatch(/echo[^\n]*secrets\./)
  })

  it('no longer mentions the shared Neon test branch', () => {
    expect(workflow).not.toContain('TEST_DATABASE_URL')
    expect(workflow).not.toContain('neon-test-branch')
  })
})

describe('docs/CI_CD.md', () => {
  /** The "Repository secrets" table: one data row per secret the owner must create. */
  const secretsTable = (() => {
    const start = docs.indexOf('### Repository secrets')
    const end = docs.indexOf('\n### ', start + 1)
    return docs.slice(start, end)
  })()
  const secretNames = [...secretsTable.matchAll(/^\| `([A-Z_]+)` \|/gm)].map((match) => match[1])

  it('lists exactly the one secret the workflow uses, by exact name', () => {
    const used = new Set([...workflow.matchAll(/secrets\.([A-Z_]+)/g)].map((match) => match[1]))

    expect([...used]).toEqual(['PRODUCTION_DATABASE_URL_UNPOOLED'])
    expect(secretNames).toEqual(['PRODUCTION_DATABASE_URL_UNPOOLED'])
  })

  it('says that integration tests do not run in CI and must be run with npm test before a push', () => {
    expect(docs).toMatch(/tes integrasi[^\n]*tidak (dijalankan|berjalan)[^\n]*CI/i)
    expect(docs).toContain('npm test')
    expect(docs).toContain('npm run test:unit')
  })

  it('describes the upgrade path with a Postgres service container', () => {
    expect(docs).toMatch(/service container/i)
    expect(docs).toMatch(/adapter-pg/)
  })

  it('explains the manual migration and the confirmation word', () => {
    expect(docs).toContain('migrate-production')
    expect(docs).toContain('workflow_dispatch')
  })
})

describe('vercel.json', () => {
  const config = JSON.parse(read('vercel.json')) as {
    regions?: string[]
    crons?: { path: string; schedule: string }[]
  }

  it('runs the functions in Singapore, next to the Neon branches in ap-southeast-1', () => {
    expect(config.regions).toEqual(['sin1'])
  })

  it('keeps the daily cleanup cron', () => {
    expect(config.crons).toEqual([
      { path: '/api/v1/internal/cron/cleanup', schedule: '0 19 * * *' },
    ])
  })
})
