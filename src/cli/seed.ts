export const USAGE = `Seed the database.

Usage:
  npm run db:seed                    create the first OWNER account (the safe default)
  npm run db:seed:sample [-- --yes]  also insert SAMPLE content (local development only)

Default (OWNER only):
  Creates the OWNER account from SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD and nothing else. This is
  the only seed that may be run against a production database. An account with the same email is
  left untouched (use npm run admin:reset-password to change a password).

--sample:
  Inserts sample business data, an outlet, services, prices, and FAQs. Every contact detail and price
  is a placeholder, so it must never reach production: it is refused when NODE_ENV=production, and
  otherwise it shows the target database and asks you to type "yes" (--yes skips the question).

Options:
  --sample   insert the sample content
  --yes      do not ask for confirmation (only with --sample)
  --help     show this text

The target database comes from DATABASE_URL and is shown before anything is changed.`

export interface SeedCliOptions {
  sample: boolean
  yes: boolean
  help: boolean
}

export type SeedParseResult = { ok: true; options: SeedCliOptions } | { ok: false; error: string }

/** Parses the flags. Unknown flags are errors, so a typo never silently picks another mode. */
export function parseSeedArgs(argv: readonly string[]): SeedParseResult {
  const options: SeedCliOptions = { sample: false, yes: false, help: false }
  for (const arg of argv) {
    switch (arg) {
      case '--help':
      case '-h':
        options.help = true
        break
      case '--sample':
        options.sample = true
        break
      case '--yes':
        options.yes = true
        break
      default:
        return { ok: false, error: `Unknown option: ${arg}` }
    }
  }
  if (options.yes && !options.sample) {
    return { ok: false, error: '--yes only applies to --sample' }
  }
  return { ok: true, options }
}

export interface SeedCliIo {
  stdout: (text: string) => void
  stderr: (text: string) => void
  /** Shows the question and returns the typed answer (empty when input is closed). */
  ask: (question: string) => Promise<string>
}

export interface SeedCliDeps {
  /** Value of NODE_ENV. */
  nodeEnv: string
  /** `host/database` of DATABASE_URL, never the credentials. */
  databaseTarget: string
  /** Whether SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are set. */
  hasOwnerCredentials: boolean
  /** Creates the OWNER; only called when credentials are set. */
  seedOwner: () => Promise<Record<string, number>>
  /** Inserts the sample content (and the OWNER when credentials are set). */
  seedSample: () => Promise<Record<string, number>>
}

function describeResult(summary: Record<string, number>): string {
  const entries = Object.entries(summary)
  return entries.length === 0
    ? 'Nothing to do: everything already exists.'
    : `Created: ${entries.map(([entity, count]) => `${entity} ${count}`).join(', ')}`
}

/** Runs the seed command and returns the exit code. */
export async function runSeed(
  argv: readonly string[],
  io: SeedCliIo,
  deps: SeedCliDeps,
): Promise<number> {
  const parsed = parseSeedArgs(argv)
  if (!parsed.ok) {
    io.stderr(`${parsed.error}\n\n${USAGE}\n`)
    return 1
  }
  const { options } = parsed
  if (options.help) {
    io.stdout(`${USAGE}\n`)
    return 0
  }

  if (!options.sample) {
    if (!deps.hasOwnerCredentials) {
      io.stderr(
        'Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12 to 128 characters): without them there is nothing to seed.\n',
      )
      return 1
    }
    io.stdout(`Target database: ${deps.databaseTarget}\nCreating the OWNER account only.\n`)
    io.stdout(`${describeResult(await deps.seedOwner())}\n`)
    return 0
  }

  if (deps.nodeEnv === 'production') {
    io.stderr(
      'Refusing to insert sample content with NODE_ENV=production: it contains placeholder contact details and prices.\n' +
        'Use npm run db:seed (OWNER only), then fill in the real data through the admin API.\n',
    )
    return 1
  }
  io.stdout(
    `Target database: ${deps.databaseTarget}\n` +
      'This inserts SAMPLE content with placeholder contact details and prices.\n' +
      'It is meant for a local development database. Never run it against production.\n',
  )
  if (!options.yes) {
    const answer = await io.ask('Type "yes" to continue: ')
    if (answer.trim() !== 'yes') {
      io.stderr('Aborted: nothing was changed.\n')
      return 1
    }
  }
  io.stdout(`${describeResult(await deps.seedSample())}\n`)
  return 0
}
