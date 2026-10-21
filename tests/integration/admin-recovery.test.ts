import { execFile } from 'node:child_process'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { NotFoundError } from '../../src/core/errors/app-error.js'
import { verifyPassword } from '../../src/core/security/password.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { recoverAdminAccount } from '../../src/modules/admin-users/index.js'
import {
  PASSWORD,
  createAdmin,
  createAdminTestApp,
  createSessionRow,
  login,
} from '../helpers/admin.js'
import { createTestPrisma, hasTestDatabase, resetDatabase } from '../helpers/db.js'

const NEW_PASSWORD = 'a recovered passphrase'

describe.skipIf(!hasTestDatabase)('admin account recovery (Neon test branch)', () => {
  let prisma: PrismaClient

  beforeAll(() => {
    prisma = createTestPrisma()
  })
  beforeEach(async () => {
    await resetDatabase(prisma)
  })
  afterAll(async () => {
    await prisma.$disconnect()
  })

  describe('recoverAdminAccount', () => {
    it('replaces the password, signs the account out everywhere, and audits it without secrets', async () => {
      const owner = await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })
      const other = await createAdmin(prisma, { email: 'other@example.id' })
      const mine = await createSessionRow(prisma, owner.id)
      const theirs = await createSessionRow(prisma, other.id)
      const { app } = createAdminTestApp()

      const result = await recoverAdminAccount({
        email: 'OWNER@example.id',
        password: NEW_PASSWORD,
        activate: false,
      })

      expect(result).toEqual({ id: owner.id, email: 'owner@example.id', activated: false })
      const stored = await prisma.adminUser.findUniqueOrThrow({ where: { id: owner.id } })
      await expect(verifyPassword(stored.passwordHash, NEW_PASSWORD)).resolves.toBe(true)
      await expect(verifyPassword(stored.passwordHash, PASSWORD)).resolves.toBe(false)
      expect(await prisma.adminSession.findUnique({ where: { id: mine.session.id } })).toBeNull()
      expect(
        await prisma.adminSession.findUnique({ where: { id: theirs.session.id } }),
      ).not.toBeNull()
      expect((await login(app, 'owner@example.id', PASSWORD)).status).toBe(401)
      expect((await login(app, 'owner@example.id', NEW_PASSWORD)).status).toBe(200)
      const [log] = await prisma.auditLog.findMany({ where: { action: 'UPDATE' } })
      expect(log).toMatchObject({
        adminUserId: null,
        entityType: 'admin_user',
        entityId: owner.id,
        metadata: { fields: ['password'], source: 'cli', activated: false },
        ipHash: null,
      })
      const audit = JSON.stringify(await prisma.auditLog.findMany())
      expect(audit).not.toContain(NEW_PASSWORD)
      expect(audit).not.toContain('argon2')
    })

    it('re-enables a deactivated OWNER only when asked', async () => {
      const owner = await createAdmin(prisma, {
        email: 'owner@example.id',
        role: 'OWNER',
        isActive: false,
      })

      await recoverAdminAccount({
        email: 'owner@example.id',
        password: NEW_PASSWORD,
        activate: false,
      })
      expect((await prisma.adminUser.findUniqueOrThrow({ where: { id: owner.id } })).isActive).toBe(
        false,
      )

      const result = await recoverAdminAccount({
        email: 'owner@example.id',
        password: NEW_PASSWORD,
        activate: true,
      })

      expect(result.activated).toBe(true)
      expect((await prisma.adminUser.findUniqueOrThrow({ where: { id: owner.id } })).isActive).toBe(
        true,
      )
      expect((await login(createAdminTestApp().app, 'owner@example.id', NEW_PASSWORD)).status).toBe(
        200,
      )
    })

    it('changes nothing for an unknown email or a weak password', async () => {
      const owner = await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })
      const session = await createSessionRow(prisma, owner.id)
      const before = (await prisma.adminUser.findUniqueOrThrow({ where: { id: owner.id } }))
        .passwordHash

      await expect(
        recoverAdminAccount({ email: 'nobody@example.id', password: NEW_PASSWORD, activate: true }),
      ).rejects.toBeInstanceOf(NotFoundError)
      await expect(
        recoverAdminAccount({ email: 'owner@example.id', password: 'short', activate: true }),
      ).rejects.toThrowError()

      expect(
        (await prisma.adminUser.findUniqueOrThrow({ where: { id: owner.id } })).passwordHash,
      ).toBe(before)
      expect(
        await prisma.adminSession.findUnique({ where: { id: session.session.id } }),
      ).not.toBeNull()
      expect(await prisma.auditLog.count()).toBe(0)
    })
  })

  describe('the admin:reset-password command', () => {
    const runCli = (args: string[], stdin: string) =>
      new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
        const child = execFile(
          'npx',
          ['tsx', 'scripts/admin-reset-password.ts', ...args],
          { timeout: 90_000 },
          (error, stdout, stderr) => {
            resolve({
              code: error === null ? 0 : typeof error.code === 'number' ? error.code : 1,
              stdout,
              stderr,
            })
          },
        )
        child.stdin?.end(stdin)
      })

    it('resets the password from standard input against the configured database', async () => {
      const owner = await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })
      await createSessionRow(prisma, owner.id)

      const result = await runCli(
        ['--email', 'owner@example.id', '--yes', '--password-stdin'],
        `${NEW_PASSWORD}\n`,
      )

      expect(result.code).toBe(0)
      expect(result.stdout).toContain('Database: ')
      expect(result.stdout).toContain('Password updated for owner@example.id')
      expect(result.stdout + result.stderr).not.toContain(NEW_PASSWORD)
      expect(result.stdout).not.toMatch(/postgres(ql)?:\/\//)
      const stored = await prisma.adminUser.findUniqueOrThrow({ where: { id: owner.id } })
      await expect(verifyPassword(stored.passwordHash, NEW_PASSWORD)).resolves.toBe(true)
      expect(await prisma.adminSession.count({ where: { adminUserId: owner.id } })).toBe(0)
      expect((await login(createAdminTestApp().app, 'owner@example.id', NEW_PASSWORD)).status).toBe(
        200,
      )
    })

    it('exits 1 and changes nothing for an unknown email', async () => {
      const owner = await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })
      const before = (await prisma.adminUser.findUniqueOrThrow({ where: { id: owner.id } }))
        .passwordHash

      const result = await runCli(
        ['--email', 'nobody@example.id', '--yes', '--password-stdin'],
        `${NEW_PASSWORD}\n`,
      )

      expect(result.code).toBe(1)
      expect(result.stderr).toContain('No admin account has the email nobody@example.id')
      expect(
        (await prisma.adminUser.findUniqueOrThrow({ where: { id: owner.id } })).passwordHash,
      ).toBe(before)
    })

    it('exits 1 without a confirmation when --yes is missing and standard input is empty', async () => {
      await createAdmin(prisma, { email: 'owner@example.id', role: 'OWNER' })

      const result = await runCli(['--email', 'owner@example.id'], '')

      expect(result.code).toBe(1)
      expect(result.stderr).toContain('Aborted')
      expect(await prisma.auditLog.count()).toBe(0)
    })
  })
})
