import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

describe('scripts/generate-openapi.ts', () => {
  it('needs no environment variables: CI has no .env, and the document must not depend on one', () => {
    const output = execFileSync(
      process.execPath,
      ['--import', 'tsx', 'scripts/generate-openapi.ts', '--check'],
      { env: {}, encoding: 'utf8', cwd: process.cwd() },
    )

    expect(output).toContain('up to date')
  })
})
