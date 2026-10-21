import { createInterface } from 'node:readline'
import { env } from '../src/config/env.js'
import { prisma } from '../src/core/db/prisma.js'
import { describeDatabase, runResetPassword, type CliIo } from '../src/cli/admin-reset-password.js'
import { recoverAdminAccount } from '../src/modules/admin-users/index.js'

/** Reads one line from the terminal without echoing the characters. */
function readHidden(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process
    if (!stdin.isTTY) {
      reject(new Error('No terminal to read the password from: use --password-stdin with --yes'))
      return
    }
    stdout.write(prompt)
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    let value = ''
    const finish = (error?: Error) => {
      stdin.setRawMode(false)
      stdin.pause()
      stdin.removeListener('data', onData)
      stdout.write('\n')
      if (error === undefined) resolve(value)
      else reject(error)
    }
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n' || char === '\u0004') return finish()
        if (char === '\u0003') return finish(new Error('Cancelled'))
        if (char === '\u007f' || char === '\b') value = value.slice(0, -1)
        else value += char
      }
    }
    stdin.on('data', onData)
  })
}

async function readAllStdin(): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk as Uint8Array))
  return Buffer.concat(chunks).toString('utf8')
}

const io: CliIo = {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
  readPassword: readHidden,
  readStdin: readAllStdin,
  // Closed or empty standard input counts as an empty answer, so the command aborts cleanly.
  ask: (question) =>
    new Promise((resolve) => {
      const readline = createInterface({ input: process.stdin, output: process.stdout })
      readline.once('close', () => {
        resolve('')
      })
      readline.question(question, (answer) => {
        resolve(answer)
        readline.close()
      })
    }),
}

try {
  process.exitCode = await runResetPassword(process.argv.slice(2), io, {
    recover: recoverAdminAccount,
    databaseTarget: describeDatabase(env.DATABASE_URL),
  })
} catch (error) {
  process.stderr.write(`Failed: ${error instanceof Error ? error.message : 'unknown error'}\n`)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
