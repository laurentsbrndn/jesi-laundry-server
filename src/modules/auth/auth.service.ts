import type { Logger } from 'pino'
import type { AuthContext } from '../../core/auth/auth-context.js'
import type { DbTransaction, TransactionRunner } from '../../core/db/transaction.js'
import { UnauthenticatedError, ValidationError } from '../../core/errors/app-error.js'
import { generateSessionToken, hashSessionToken } from '../../core/security/session-token.js'
import type { AuditService } from '../audit/index.js'
import type { AuthRepository } from './auth.repository.js'

const DAY_MS = 24 * 60 * 60 * 1000
/** A session with less than this left is renewed when used (spec section 7). */
const RENEW_THRESHOLD_MS = DAY_MS
/** lastUsedAt is refreshed at most this often, so most requests make no database write. */
const TOUCH_INTERVAL_MS = 15 * 60 * 1000
const MAX_USER_AGENT_LENGTH = 512

export const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password'

interface PasswordHasher {
  hash: (password: string) => Promise<string>
  verify: (passwordHash: string, password: string) => Promise<boolean>
  /** A hash to verify against when there is no real one, so the work stays the same. */
  dummyHash: () => Promise<string>
}

interface AuthServiceDeps {
  repository: AuthRepository
  audit: Pick<AuditService, 'record'>
  transaction: TransactionRunner
  passwords: PasswordHasher
  sessionTtlDays: number
  clock?: () => Date
  logger: Logger
}

export interface RequestContext {
  ipHash: string
  /** Hashes of each place the visitor IP could come from, logged on failed logins (see getClientIp). */
  ipSources?: Record<string, string | null> | undefined
  userAgent?: string | undefined
}

export interface Authenticated {
  auth: AuthContext
  /** Set when the session was extended, so the cookie must be re-issued with the new expiry. */
  renewedUntil?: Date
}

export function createAuthService({
  repository,
  audit,
  transaction,
  passwords,
  sessionTtlDays,
  clock = () => new Date(),
  logger,
}: AuthServiceDeps) {
  const ttlMs = sessionTtlDays * DAY_MS

  return {
    /**
     * Unknown email, wrong password, and inactive account all run one password verify and give the
     * same error, so neither the answer nor the timing says which accounts exist.
     */
    async login(
      credentials: { email: string; password: string },
      context: RequestContext,
    ): Promise<{ user: AuthContext['user']; token: string; expiresAt: Date }> {
      const user = await repository.findUserByEmail(credentials.email)
      const usable = user !== null && user.isActive
      const passwordHash = usable ? user.passwordHash : await passwords.dummyHash()
      const matches = await passwords.verify(passwordHash, credentials.password)
      if (!usable || !matches) {
        logger.warn({ ipHash: context.ipHash, ipSources: context.ipSources }, 'Failed admin login')
        throw new UnauthenticatedError(INVALID_CREDENTIALS_MESSAGE)
      }

      const now = clock()
      const expiresAt = new Date(now.getTime() + ttlMs)
      const token = generateSessionToken()
      const userAgent = context.userAgent?.slice(0, MAX_USER_AGENT_LENGTH)
      await transaction(async (tx) => {
        const session = await repository.createSession(
          {
            adminUserId: user.id,
            tokenHash: hashSessionToken(token),
            expiresAt,
            ipHash: context.ipHash,
            userAgent: userAgent === '' ? undefined : userAgent,
          },
          tx,
        )
        await repository.markLogin(user.id, now, tx)
        await audit.record(
          {
            adminUserId: user.id,
            action: 'LOGIN',
            entityType: 'admin_session',
            entityId: session.id,
            ipHash: context.ipHash,
          },
          tx,
        )
      })
      return {
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        token,
        expiresAt,
      }
    },

    /** Resolves a session token to the signed-in admin, or null. Renews sessions close to expiry. */
    async authenticate(token: string): Promise<Authenticated | null> {
      const session = await repository.findSessionByTokenHash(hashSessionToken(token))
      if (session === null) return null

      const now = clock()
      if (session.expiresAt <= now || !session.adminUser.isActive) {
        await repository.deleteSession(session.id)
        return null
      }

      let expiresAt = session.expiresAt
      let renewedUntil: Date | undefined
      if (session.expiresAt.getTime() - now.getTime() < RENEW_THRESHOLD_MS) {
        expiresAt = new Date(now.getTime() + ttlMs)
        renewedUntil = expiresAt
        await repository.extendSession(session.id, expiresAt, now)
      } else if (now.getTime() - session.lastUsedAt.getTime() > TOUCH_INTERVAL_MS) {
        await repository.touchSession(session.id, now)
      }

      const user = session.adminUser
      return {
        auth: {
          user: { id: user.id, email: user.email, name: user.name, role: user.role },
          sessionId: session.id,
          expiresAt: expiresAt.getTime(),
        },
        ...(renewedUntil !== undefined && { renewedUntil }),
      }
    },

    /** Deletes the session behind the token, if any. Never fails because the session is gone. */
    async logout(token: string | undefined, context: RequestContext): Promise<void> {
      if (token === undefined) return
      const session = await repository.findSessionByTokenHash(hashSessionToken(token))
      if (session === null) return

      await transaction(async (tx) => {
        await repository.deleteSession(session.id, tx)
        // Only a still-valid session counts as a logout worth auditing.
        if (session.expiresAt > clock() && session.adminUser.isActive) {
          await audit.record(
            {
              adminUserId: session.adminUser.id,
              action: 'LOGOUT',
              entityType: 'admin_session',
              entityId: session.id,
              ipHash: context.ipHash,
            },
            tx,
          )
        }
      })
    },

    /**
     * A wrong current password is a 400 on that field, not a 401, so the frontend does not take it for
     * an expired session. All other sessions of the user are revoked; the current one stays.
     */
    async changePassword(
      input: { userId: string; sessionId: string; currentPassword: string; newPassword: string },
      context: RequestContext,
    ): Promise<void> {
      const currentHash = await repository.findPasswordHash(input.userId)
      const matches =
        currentHash !== null && (await passwords.verify(currentHash, input.currentPassword))
      if (!matches) {
        throw new ValidationError([
          { path: 'body.currentPassword', message: 'Incorrect password', code: 'custom' },
        ])
      }

      const newHash = await passwords.hash(input.newPassword)
      await transaction(async (tx: DbTransaction) => {
        await repository.updatePasswordHash(input.userId, newHash, tx)
        await repository.deleteOtherSessions(input.userId, input.sessionId, tx)
        await audit.record(
          {
            adminUserId: input.userId,
            action: 'UPDATE',
            entityType: 'admin_user',
            entityId: input.userId,
            metadata: { fields: ['password'], revokedOtherSessions: true },
            ipHash: context.ipHash,
          },
          tx,
        )
      })
    },
  }
}

export type AuthService = ReturnType<typeof createAuthService>
