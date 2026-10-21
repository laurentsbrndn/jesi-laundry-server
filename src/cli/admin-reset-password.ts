import { z } from 'zod'
import { NotFoundError, ValidationError } from '../core/errors/app-error.js'

export const USAGE = `Reset an admin password (account recovery).

Usage:
  npm run admin:reset-password -- --email <email> [--activate] [--yes] [--password-stdin]

Options:
  --email <email>     the admin account to recover (required)
  --activate          also re-enable the account if it is deactivated
  --yes               do not ask for confirmation
  --password-stdin    read the new password from standard input (requires --yes)
  --help              show this text

The new password is never a command-line argument. It is asked twice without echo, or read from
standard input. It must be 12 to 128 characters. All sessions of the account end.
The target database comes from DATABASE_URL, shown before anything is changed.`

export interface CliOptions {
  email: string
  activate: boolean
  yes: boolean
  passwordStdin: boolean
  help: boolean
}

export type ParseResult = { ok: true; options: CliOptions } | { ok: false; error: string }

const emailSchema = z.email().max(254)

/** Parses `--flag` and `--flag value` / `--flag=value`. Unknown flags are errors. */
export function parseArgs(argv: readonly string[]): ParseResult {
  const options: CliOptions = {
    email: '',
    activate: false,
    yes: false,
    passwordStdin: false,
    help: false,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? ''
    const [flag, inline] = arg.split(/=(.*)/s, 2) as [string, string | undefined]
    switch (flag) {
      case '--help':
      case '-h':
        options.help = true
        break
      case '--activate':
        options.activate = true
        break
      case '--yes':
        options.yes = true
        break
      case '--password-stdin':
        options.passwordStdin = true
        break
      case '--email': {
        const value = inline ?? argv[(i += 1)]
        if (value === undefined || value.startsWith('--')) {
          return { ok: false, error: '--email needs a value' }
        }
        options.email = value.trim().toLowerCase()
        break
      }
      default:
        return { ok: false, error: `Unknown option: ${flag}` }
    }
  }
  if (options.help) return { ok: true, options }
  if (options.email === '') return { ok: false, error: '--email is required' }
  if (!emailSchema.safeParse(options.email).success) {
    return { ok: false, error: '--email is not a valid email address' }
  }
  if (options.passwordStdin && !options.yes) {
    return {
      ok: false,
      error: '--password-stdin requires --yes (standard input carries the password)',
    }
  }
  return { ok: true, options }
}

/** "host/database" of a connection string, without user or password. */
export function describeDatabase(connectionString: string): string {
  try {
    const url = new URL(connectionString)
    return `${url.hostname}${url.pathname}`
  } catch {
    return 'unknown database'
  }
}

export interface CliIo {
  stdout: (text: string) => void
  stderr: (text: string) => void
  /** Asks without echoing the typed characters. */
  readPassword: (prompt: string) => Promise<string>
  /** Everything piped to standard input. */
  readStdin: () => Promise<string>
  /** Shows the question and returns the typed answer. */
  ask: (question: string) => Promise<string>
}

export interface CliDeps {
  recover: (input: {
    email: string
    password: string
    activate: boolean
  }) => Promise<{ id: string; email: string; activated: boolean }>
  databaseTarget: string
}

/** Runs the command and returns the process exit code. Never prints the password or any hash. */
export async function runResetPassword(
  argv: readonly string[],
  io: CliIo,
  deps: CliDeps,
): Promise<number> {
  const parsed = parseArgs(argv)
  if (!parsed.ok) {
    io.stderr(`${parsed.error}\n\n${USAGE}\n`)
    return 1
  }
  const { options } = parsed
  if (options.help) {
    io.stdout(`${USAGE}\n`)
    return 0
  }

  io.stdout(
    `Database: ${deps.databaseTarget}\nAccount:  ${options.email}${options.activate ? ' (will be re-enabled if deactivated)' : ''}\n`,
  )
  if (!options.yes) {
    const answer = await io.ask('Type "yes" to continue: ')
    if (answer.trim() !== 'yes') {
      io.stderr('Aborted. Nothing was changed.\n')
      return 1
    }
  }

  let password: string
  if (options.passwordStdin) {
    password = (await io.readStdin()).replace(/\r?\n$/, '')
  } else {
    password = await io.readPassword('New password: ')
    const again = await io.readPassword('Repeat the new password: ')
    if (password !== again) {
      io.stderr('The passwords do not match. Nothing was changed.\n')
      return 1
    }
  }

  try {
    const result = await deps.recover({
      email: options.email,
      password,
      activate: options.activate,
    })
    io.stdout(
      `Password updated for ${result.email}. All of its sessions were ended.${result.activated ? ' The account was re-enabled.' : ''}\n`,
    )
    return 0
  } catch (error) {
    if (error instanceof NotFoundError) {
      io.stderr(`No admin account has the email ${options.email}. Nothing was changed.\n`)
    } else if (error instanceof ValidationError) {
      io.stderr('The password must be 12 to 128 characters. Nothing was changed.\n')
    } else {
      io.stderr(`Failed: ${error instanceof Error ? error.message : 'unknown error'}\n`)
    }
    return 1
  }
}
