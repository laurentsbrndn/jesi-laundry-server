import { describe, expect, it, vi } from 'vitest'
import { parseSeedArgs, runSeed, type SeedCliDeps, type SeedCliIo } from './seed.js'

function setup(overrides: Partial<SeedCliDeps> = {}, answer = 'yes') {
  const out: string[] = []
  const err: string[] = []
  const ask = vi.fn((_question: string) => Promise.resolve(answer))
  const io: SeedCliIo = {
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
    ask,
  }
  const seedOwner = vi.fn(() => Promise.resolve({ adminUser: 1 }))
  const seedSample = vi.fn(() => Promise.resolve({ adminUser: 1, service: 8 }))
  const deps: SeedCliDeps = {
    nodeEnv: 'development',
    databaseTarget: 'ep-example.ap-southeast-1.aws.neon.tech/neondb',
    hasOwnerCredentials: true,
    seedOwner,
    seedSample,
    ...overrides,
  }
  return { io, deps, out, err, ask, seedOwner, seedSample }
}

describe('parseSeedArgs', () => {
  it('defaults to the OWNER-only seed', () => {
    expect(parseSeedArgs([])).toEqual({
      ok: true,
      options: { sample: false, yes: false, help: false },
    })
  })

  it('reads the flags', () => {
    expect(parseSeedArgs(['--sample', '--yes'])).toEqual({
      ok: true,
      options: { sample: true, yes: true, help: false },
    })
    expect(parseSeedArgs(['-h'])).toMatchObject({ ok: true, options: { help: true } })
  })

  it.each([
    ['an unknown flag', ['--samples']],
    ['a positional argument', ['sample']],
    ['--yes without --sample', ['--yes']],
  ])('rejects %s', (_case, argv) => {
    expect(parseSeedArgs(argv)).toMatchObject({ ok: false })
  })
})

describe('runSeed: the default (OWNER only)', () => {
  it('creates the OWNER and nothing else, and shows the target database', async () => {
    const { io, deps, out, seedOwner, seedSample, ask } = setup()

    const code = await runSeed([], io, deps)

    expect(code).toBe(0)
    expect(seedOwner).toHaveBeenCalledOnce()
    expect(seedSample).not.toHaveBeenCalled()
    expect(ask).not.toHaveBeenCalled()
    expect(out.join('')).toContain('ep-example.ap-southeast-1.aws.neon.tech/neondb')
    expect(out.join('')).toContain('OWNER account only')
  })

  it('is allowed with NODE_ENV=production: it is the production bootstrap', async () => {
    const { io, deps, seedOwner } = setup({ nodeEnv: 'production' })

    expect(await runSeed([], io, deps)).toBe(0)
    expect(seedOwner).toHaveBeenCalledOnce()
  })

  it('fails without the OWNER credentials, changing nothing', async () => {
    const { io, deps, err, seedOwner, seedSample } = setup({ hasOwnerCredentials: false })

    expect(await runSeed([], io, deps)).toBe(1)
    expect(err.join('')).toContain('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD')
    expect(seedOwner).not.toHaveBeenCalled()
    expect(seedSample).not.toHaveBeenCalled()
  })

  it('says so when the account already exists', async () => {
    const { io, deps, out } = setup({ seedOwner: () => Promise.resolve({}) })

    expect(await runSeed([], io, deps)).toBe(0)
    expect(out.join('')).toContain('Nothing to do')
  })
})

describe('runSeed: --sample', () => {
  it('is refused in production, before anything is asked or changed', async () => {
    const { io, deps, err, ask, seedOwner, seedSample } = setup({ nodeEnv: 'production' })

    expect(await runSeed(['--sample'], io, deps)).toBe(1)
    expect(await runSeed(['--sample', '--yes'], io, deps)).toBe(1)
    expect(err.join('')).toContain('Refusing to insert sample content with NODE_ENV=production')
    expect(ask).not.toHaveBeenCalled()
    expect(seedOwner).not.toHaveBeenCalled()
    expect(seedSample).not.toHaveBeenCalled()
  })

  it('shows the target and the warning, and inserts after the answer "yes"', async () => {
    const { io, deps, out, ask, seedSample } = setup()

    expect(await runSeed(['--sample'], io, deps)).toBe(0)
    expect(ask).toHaveBeenCalledOnce()
    expect(seedSample).toHaveBeenCalledOnce()
    const shown = out.join('')
    expect(shown).toContain('ep-example.ap-southeast-1.aws.neon.tech/neondb')
    expect(shown).toContain('Never run it against production')
    expect(shown).toContain('service 8')
  })

  it.each(['', 'no', 'y', 'YES please', 'Yes'])('aborts on the answer %j', async (answer) => {
    const { io, deps, err, seedSample } = setup({}, answer)

    expect(await runSeed(['--sample'], io, deps)).toBe(1)
    expect(seedSample).not.toHaveBeenCalled()
    expect(err.join('')).toContain('nothing was changed')
  })

  it('skips the question with --yes (outside production)', async () => {
    const { io, deps, ask, seedSample } = setup()

    expect(await runSeed(['--sample', '--yes'], io, deps)).toBe(0)
    expect(ask).not.toHaveBeenCalled()
    expect(seedSample).toHaveBeenCalledOnce()
  })

  it('works without OWNER credentials (the sample content is seeded, the OWNER is skipped)', async () => {
    const { io, deps, seedSample } = setup({ hasOwnerCredentials: false })

    expect(await runSeed(['--sample', '--yes'], io, deps)).toBe(0)
    expect(seedSample).toHaveBeenCalledOnce()
  })
})

describe('runSeed: help and bad input', () => {
  it('prints the usage and changes nothing', async () => {
    const { io, deps, out, seedOwner, seedSample } = setup()

    expect(await runSeed(['--help'], io, deps)).toBe(0)
    expect(out.join('')).toContain('npm run db:seed')
    expect(seedOwner).not.toHaveBeenCalled()
    expect(seedSample).not.toHaveBeenCalled()
  })

  it('refuses an unknown flag and prints the usage', async () => {
    const { io, deps, err, seedOwner } = setup()

    expect(await runSeed(['--everything'], io, deps)).toBe(1)
    expect(err.join('')).toContain('Unknown option: --everything')
    expect(seedOwner).not.toHaveBeenCalled()
  })
})
