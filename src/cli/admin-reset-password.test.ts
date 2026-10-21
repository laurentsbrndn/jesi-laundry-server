import { describe, expect, it, vi } from 'vitest'
import { NotFoundError, ValidationError } from '../core/errors/app-error.js'
import {
  describeDatabase,
  parseArgs,
  runResetPassword,
  type CliDeps,
  type CliIo,
} from './admin-reset-password.js'

describe('parseArgs', () => {
  const options = (argv: string[]) => {
    const result = parseArgs(argv)
    if (!result.ok) throw new Error(result.error)
    return result.options
  }

  it('parses the email in both forms and lowercases it', () => {
    expect(options(['--email', 'Owner@Example.ID']).email).toBe('owner@example.id')
    expect(options(['--email=Owner@Example.ID']).email).toBe('owner@example.id')
  })

  it('parses the flags', () => {
    expect(options(['--email', 'a@example.id', '--activate', '--yes'])).toMatchObject({
      activate: true,
      yes: true,
      passwordStdin: false,
    })
    expect(options(['--email', 'a@example.id', '--yes', '--password-stdin']).passwordStdin).toBe(
      true,
    )
  })

  it('treats --help as valid without an email', () => {
    expect(options(['--help']).help).toBe(true)
    expect(options(['-h']).help).toBe(true)
  })

  it.each([
    ['no arguments', [], '--email is required'],
    ['a missing value', ['--email'], '--email needs a value'],
    ['a flag in place of the value', ['--email', '--yes'], '--email needs a value'],
    ['an invalid email', ['--email', 'not-an-email'], 'not a valid email'],
    ['an unknown option', ['--email', 'a@example.id', '--force'], 'Unknown option: --force'],
    [
      'a password flag',
      ['--email', 'a@example.id', '--password', 'secret'],
      'Unknown option: --password',
    ],
    ['stdin without --yes', ['--email', 'a@example.id', '--password-stdin'], 'requires --yes'],
  ])('rejects %s', (_case, argv, message) => {
    const result = parseArgs(argv)

    expect(result.ok).toBe(false)
    expect(result.ok ? '' : result.error).toContain(message)
  })
})

describe('describeDatabase', () => {
  it('shows host and database only, never credentials', () => {
    const text = describeDatabase(
      'postgresql://user:s3cret@ep-x-pooler.ap.aws.neon.tech/neondb?sslmode=require',
    )

    expect(text).toBe('ep-x-pooler.ap.aws.neon.tech/neondb')
    expect(text).not.toContain('s3cret')
    expect(text).not.toContain('user')
  })

  it('does not throw on garbage', () => {
    expect(describeDatabase('not a url')).toBe('unknown database')
  })
})

describe('runResetPassword', () => {
  const GOOD_PASSWORD = 'a long enough passphrase'

  function setup(
    overrides: {
      answers?: string[]
      passwords?: string[]
      stdin?: string
      recover?: CliDeps['recover']
    } = {},
  ) {
    const out: string[] = []
    const err: string[] = []
    const answers = [...(overrides.answers ?? ['yes'])]
    const passwords = [...(overrides.passwords ?? [GOOD_PASSWORD, GOOD_PASSWORD])]
    const ask = vi.fn(() => Promise.resolve(answers.shift() ?? ''))
    const readPassword = vi.fn(() => Promise.resolve(passwords.shift() ?? ''))
    const io: CliIo = {
      stdout: (text) => out.push(text),
      stderr: (text) => err.push(text),
      readPassword,
      readStdin: () => Promise.resolve(overrides.stdin ?? `${GOOD_PASSWORD}\n`),
      ask,
    }
    const recover = vi.fn(
      overrides.recover ??
        (() => Promise.resolve({ id: 'u1', email: 'owner@example.id', activated: false })),
    )
    const deps: CliDeps = { recover, databaseTarget: 'host.example/neondb' }
    return { io, deps, out, err, ask, readPassword, recover }
  }

  const run = (argv: string[], s: ReturnType<typeof setup>) => runResetPassword(argv, s.io, s.deps)
  const base = ['--email', 'owner@example.id']

  it('shows the target database and account before asking, then recovers the account', async () => {
    const s = setup()

    const code = await run(base, s)

    expect(code).toBe(0)
    expect(s.out.join('')).toContain('Database: host.example/neondb')
    expect(s.out.join('')).toContain('Account:  owner@example.id')
    expect(s.ask).toHaveBeenCalledOnce()
    expect(s.recover).toHaveBeenCalledWith({
      email: 'owner@example.id',
      password: GOOD_PASSWORD,
      activate: false,
    })
    expect(s.out.join('')).toContain('Password updated for owner@example.id')
  })

  it.each(['', 'y', 'no', 'YES', 'yes please'])(
    'aborts without changes when the answer is %j',
    async (answer) => {
      const s = setup({ answers: [answer] })

      const code = await run(base, s)

      expect(code).toBe(1)
      expect(s.recover).not.toHaveBeenCalled()
      expect(s.readPassword).not.toHaveBeenCalled()
      expect(s.err.join('')).toContain('Aborted')
    },
  )

  it('skips the confirmation with --yes', async () => {
    const s = setup()

    await run([...base, '--yes'], s)

    expect(s.ask).not.toHaveBeenCalled()
    expect(s.recover).toHaveBeenCalledOnce()
  })

  it('asks for the password twice and refuses a mismatch', async () => {
    const s = setup({ passwords: [GOOD_PASSWORD, 'something else entirely'] })

    const code = await run([...base, '--yes'], s)

    expect(code).toBe(1)
    expect(s.readPassword).toHaveBeenCalledTimes(2)
    expect(s.recover).not.toHaveBeenCalled()
    expect(s.err.join('')).toContain('do not match')
  })

  it('reads the password from standard input and strips one trailing newline', async () => {
    const s = setup({ stdin: `${GOOD_PASSWORD}\r\n` })

    await run([...base, '--yes', '--password-stdin'], s)

    expect(s.readPassword).not.toHaveBeenCalled()
    expect(s.recover).toHaveBeenCalledWith(expect.objectContaining({ password: GOOD_PASSWORD }))
  })

  it('passes --activate and reports the re-enabled account', async () => {
    const s = setup({
      recover: () => Promise.resolve({ id: 'u1', email: 'owner@example.id', activated: true }),
    })

    await run([...base, '--yes', '--activate'], s)

    expect(s.recover).toHaveBeenCalledWith(expect.objectContaining({ activate: true }))
    expect(s.out.join('')).toContain('re-enabled')
  })

  it('reports an unknown account without a stack trace and exits 1', async () => {
    const s = setup({ recover: () => Promise.reject(new NotFoundError('Admin user not found')) })

    const code = await run([...base, '--yes'], s)

    expect(code).toBe(1)
    expect(s.err.join('')).toContain('No admin account has the email owner@example.id')
  })

  it('reports a rejected password without echoing it', async () => {
    const s = setup({
      passwords: ['short', 'short'],
      recover: () => Promise.reject(new ValidationError([{ path: 'password' }])),
    })

    const code = await run([...base, '--yes'], s)

    expect(code).toBe(1)
    expect(s.err.join('')).toContain('12 to 128 characters')
    expect(s.err.join('')).not.toContain('short')
  })

  it('reports unexpected failures by message only', async () => {
    const s = setup({ recover: () => Promise.reject(new Error('connection refused')) })

    const code = await run([...base, '--yes'], s)

    expect(code).toBe(1)
    expect(s.err.join('')).toBe('Failed: connection refused\n')
  })

  it('never prints the password, in any output', async () => {
    const s = setup()

    await run([...base, '--yes'], s)

    expect([...s.out, ...s.err].join('')).not.toContain(GOOD_PASSWORD)
  })

  it('prints usage for --help and for bad arguments', async () => {
    const help = setup()
    const bad = setup()

    expect(await run(['--help'], help)).toBe(0)
    expect(await run(['--bogus'], bad)).toBe(1)
    expect(help.out.join('')).toContain('Usage:')
    expect(bad.err.join('')).toContain('Unknown option: --bogus')
    expect(bad.recover).not.toHaveBeenCalled()
  })
})
