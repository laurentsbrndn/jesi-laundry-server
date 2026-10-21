import type { Express, Router } from 'express'
import request from 'supertest'
import { createAuthModule } from '../../src/modules/auth/index.js'
import { createMemoryRateLimiter } from '../../src/core/rate-limit/memory-rate-limiter.js'
import type { RateLimiter } from '../../src/core/rate-limit/rate-limiter.js'
import { generateSessionToken, hashSessionToken } from '../../src/core/security/session-token.js'
import { hashPassword } from '../../src/core/security/password.js'
import type { PrismaClient } from '../../src/generated/prisma/client.js'
import { createTestApp } from './app.js'

export const ALLOWED_ORIGIN = 'http://localhost:5173'
export const PASSWORD = 'correct horse battery'
export const COOKIE_NAME = 'jl_session'
export const DAY = 24 * 60 * 60 * 1000

let sharedHash: Promise<string> | undefined
/** One argon2 hash for PASSWORD, computed once per test file. */
export function passwordHash(): Promise<string> {
  sharedHash ??= hashPassword(PASSWORD)
  return sharedHash
}

let counter = 0

export async function createAdmin(
  prisma: PrismaClient,
  overrides: Partial<{
    email: string
    name: string
    role: 'OWNER' | 'EDITOR'
    isActive: boolean
  }> = {},
) {
  counter += 1
  return prisma.adminUser.create({
    data: {
      email: overrides.email ?? `admin${counter}@example.id`,
      name: overrides.name ?? `Admin ${counter}`,
      passwordHash: await passwordHash(),
      role: overrides.role ?? 'EDITOR',
      isActive: overrides.isActive ?? true,
    },
  })
}

/** Inserts a session row directly and returns the raw token (the database only keeps its hash). */
export async function createSessionRow(
  prisma: PrismaClient,
  adminUserId: string,
  overrides: Partial<{ expiresAt: Date; lastUsedAt: Date }> = {},
) {
  const token = generateSessionToken()
  const session = await prisma.adminSession.create({
    data: {
      adminUserId,
      tokenHash: hashSessionToken(token),
      expiresAt: overrides.expiresAt ?? new Date(Date.now() + 7 * DAY),
      ...(overrides.lastUsedAt !== undefined && { lastUsedAt: overrides.lastUsedAt }),
    },
  })
  return { token, session, cookie: `${COOKIE_NAME}=${token}` }
}

/** Reads one cookie's raw Set-Cookie line from a response, if present. */
export function setCookieLine(
  res: { headers: Record<string, unknown> },
  name = COOKIE_NAME,
): string | undefined {
  const raw = res.headers['set-cookie']
  const lines = Array.isArray(raw) ? (raw as string[]) : typeof raw === 'string' ? [raw] : []
  return lines.find((line) => line.startsWith(`${name}=`))
}

export function cookieValue(line: string | undefined): string {
  return line?.split(';')[0]?.split('=').slice(1).join('=') ?? ''
}

export interface TestAdminApp {
  app: Express
  loginLimiter: RateLimiter
  passwordLimiter: RateLimiter
}

/** The real app with fresh in-memory limiters (5 per 15 minutes), unless others are given. */
export function createAdminTestApp(
  limiters: Partial<{
    loginLimiter: RateLimiter
    passwordLimiter: RateLimiter
    mediaAdminRouter: Router
  }> = {},
): TestAdminApp {
  const loginLimiter =
    limiters.loginLimiter ?? createMemoryRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 })
  const passwordLimiter =
    limiters.passwordLimiter ?? createMemoryRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 })
  const auth = createAuthModule({ loginLimiter, passwordLimiter })
  return {
    app: createTestApp({
      auth,
      ...(limiters.mediaAdminRouter !== undefined && {
        mediaAdminRouter: limiters.mediaAdminRouter,
      }),
    }),
    loginLimiter,
    passwordLimiter,
  }
}

export function login(app: Express, email: string, password: string, ip = '203.0.113.7') {
  return request(app)
    .post('/api/v1/admin/auth/login')
    .set('Origin', ALLOWED_ORIGIN)
    .set('X-Real-IP', ip)
    .set('User-Agent', 'IntegrationTest/1.0')
    .send({ email, password })
}

/** Keys that must never appear in an API response. */
export const SECRET_KEYS = ['passwordHash', 'tokenHash', 'ipHash', 'password'] as const
