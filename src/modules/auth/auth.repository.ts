import type { DbTransaction } from '../../core/db/transaction.js'

type AuthDb = Pick<DbTransaction, 'adminUser' | 'adminSession'>

const userSelect = { id: true, email: true, name: true, role: true, isActive: true } as const

export interface NewSession {
  adminUserId: string
  tokenHash: string
  expiresAt: Date
  ipHash: string
  userAgent?: string | undefined
}

export function createAuthRepository(client: AuthDb) {
  return {
    findUserByEmail(email: string) {
      return client.adminUser.findUnique({
        where: { email },
        select: { ...userSelect, passwordHash: true },
      })
    },

    async findPasswordHash(userId: string): Promise<string | null> {
      const row = await client.adminUser.findUnique({
        where: { id: userId },
        select: { passwordHash: true },
      })
      return row === null ? null : row.passwordHash
    },

    findSessionByTokenHash(tokenHash: string) {
      return client.adminSession.findUnique({
        where: { tokenHash },
        select: { id: true, expiresAt: true, lastUsedAt: true, adminUser: { select: userSelect } },
      })
    },

    async createSession(data: NewSession, tx: AuthDb): Promise<{ id: string }> {
      return tx.adminSession.create({
        data: {
          adminUserId: data.adminUserId,
          tokenHash: data.tokenHash,
          expiresAt: data.expiresAt,
          ipHash: data.ipHash,
          ...(data.userAgent !== undefined && { userAgent: data.userAgent }),
        },
        select: { id: true },
      })
    },

    async markLogin(userId: string, at: Date, tx: AuthDb): Promise<void> {
      await tx.adminUser.update({
        where: { id: userId },
        data: { lastLoginAt: at },
        select: { id: true },
      })
    },

    async extendSession(id: string, expiresAt: Date, lastUsedAt: Date): Promise<void> {
      await client.adminSession.update({
        where: { id },
        data: { expiresAt, lastUsedAt },
        select: { id: true },
      })
    },

    async touchSession(id: string, lastUsedAt: Date): Promise<void> {
      await client.adminSession.update({
        where: { id },
        data: { lastUsedAt },
        select: { id: true },
      })
    },

    /** No error when the session is already gone (for example a concurrent logout). */
    async deleteSession(id: string, tx?: AuthDb): Promise<void> {
      await (tx ?? client).adminSession.deleteMany({ where: { id } })
    },

    /** Signs the user out everywhere (deactivation, password reset). */
    async deleteAllSessions(userId: string, tx: AuthDb): Promise<void> {
      await tx.adminSession.deleteMany({ where: { adminUserId: userId } })
    },

    async deleteOtherSessions(userId: string, keepSessionId: string, tx: AuthDb): Promise<void> {
      await tx.adminSession.deleteMany({
        where: { adminUserId: userId, id: { not: keepSessionId } },
      })
    },

    async updatePasswordHash(userId: string, passwordHash: string, tx: AuthDb): Promise<void> {
      await tx.adminUser.update({
        where: { id: userId },
        data: { passwordHash },
        select: { id: true },
      })
    },
  }
}

export type AuthRepository = ReturnType<typeof createAuthRepository>
