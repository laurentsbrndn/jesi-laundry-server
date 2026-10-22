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

  it('queues runs on the shared test branch instead of cancelling or overlapping them', () => {
    expect(verify).toMatch(
      /concurrency:\n {6}group: neon-test-branch\n {6}cancel-in-progress: false\n {6}queue: max/,
    )
  })

  it('runs lint, typecheck, the OpenAPI check, and the tests, in that order', () => {
    const order = ['npm run lint', 'npm run typecheck', 'npm run docs:openapi:check', 'npm test']
    const positions = order.map((command) => verify.indexOf(`run: ${command}`))

    expect(positions.every((position) => position > -1)).toBe(true)
    expect([...positions].sort((a, b) => a - b)).toEqual(positions)
  })

  it('fails instead of silently skipping the integration tests when the test secret is missing', () => {
    expect(verify).toContain('if [ -z "$TEST_DATABASE_URL" ]; then')
    expect(verify).toContain('exit 1')
  })

  it('gives the test database URL only to the check and the test step', () => {
    const lines = verify.split('\n').filter((line) => line.includes('secrets.'))

    expect(lines).toHaveLength(2)
    expect(
      lines.every((line) => line.includes('TEST_DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}')),
    ).toBe(true)
    expect(verify).not.toMatch(/\n {4}env:/)
  })

  it('never hands production credentials or DATABASE_URL to the test job', () => {
    expect(verify).not.toContain('PRODUCTION_DATABASE_URL_UNPOOLED')
    expect(verify).not.toMatch(/\bDATABASE_URL(_UNPOOLED)?:/)
  })

  it('migrates production only by hand, on main, after the checks, with a typed confirmation', () => {
    expect(migrate).toContain('needs: verify')
    expect(migrate).toContain("github.event_name == 'workflow_dispatch'")
    expect(migrate).toContain('inputs.migrate_production == true')
    expect(migrate).toContain("inputs.confirm == 'migrate-production'")
    expect(migrate).toContain("github.ref == 'refs/heads/main'")
    expect(workflow).toMatch(/migrate_production:[\s\S]*?type: boolean\n\s+default: false/)
  })

  it('keeps production migrations out of every automatic trigger', () => {
    expect(migrate).toContain("github.event_name == 'workflow_dispatch'")
    expect(workflow.match(/prisma migrate deploy/g)).toHaveLength(1)
    expect(workflow.indexOf('prisma migrate deploy')).toBeGreaterThan(
      workflow.indexOf('migrate-production:'),
    )
  })

  it('serializes production migrations and uses the production secret only there', () => {
    expect(migrate).toMatch(
      /concurrency:\n {6}group: production-migrations\n {6}cancel-in-progress: false/,
    )
    expect(workflow.match(/secrets\.PRODUCTION_DATABASE_URL_UNPOOLED/g)).toHaveLength(2)
    expect(workflow.split('secrets.PRODUCTION_DATABASE_URL_UNPOOLED').length - 1).toBe(
      migrate.split('secrets.PRODUCTION_DATABASE_URL_UNPOOLED').length - 1,
    )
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
})

describe('docs/CI_CD.md', () => {
  it('lists every secret the workflow uses, by exact name, and no secret it does not use', () => {
    const used = new Set([...workflow.matchAll(/secrets\.([A-Z_]+)/g)].map((match) => match[1]))

    expect([...used].sort()).toEqual(['PRODUCTION_DATABASE_URL_UNPOOLED', 'TEST_DATABASE_URL'])
    for (const name of used) expect(docs, name).toContain(`\`${name}\``)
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
