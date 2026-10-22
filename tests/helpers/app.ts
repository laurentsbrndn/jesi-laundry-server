import type { Express, Router } from 'express'
import { createApp } from '../../src/core/http/create-app.js'
import type { AuthModule } from '../../src/modules/auth/index.js'

/** The real app against the Neon test branch, with the public rate limit out of the way. */
export function createTestApp(
  options: {
    inquiriesRouter?: Router
    auth?: AuthModule
    mediaAdminRouter?: Router
    internalRouter?: Router
  } = {},
): Express {
  return createApp({
    ...(options.auth !== undefined && { auth: options.auth }),
    ...(options.mediaAdminRouter !== undefined && { mediaAdminRouter: options.mediaAdminRouter }),
    ...(options.internalRouter !== undefined && { internalRouter: options.internalRouter }),
    ...(options.inquiriesRouter !== undefined && { inquiriesRouter: options.inquiriesRouter }),
    publicLimiter: {
      limit: () => Promise.resolve({ allowed: true, remaining: 1000, resetAt: 0 }),
    },
  })
}

export const PUBLIC_CACHE_CONTROL = 'public, max-age=0, s-maxage=60, stale-while-revalidate=600'

/** Fields that must never reach the public API. */
export const INTERNAL_FIELDS = [
  'createdAt',
  'updatedAt',
  'sortOrder',
  'isActive',
  'isPublished',
  'status',
  'categoryId',
  'serviceId',
  'outletId',
  'mediaId',
  'passwordHash',
  'ipHash',
] as const

/** Recursively collects every key in a JSON value. */
export function collectKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, keys)
  } else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      keys.add(key)
      collectKeys(child, keys)
    }
  }
  return keys
}

/** The envelope of an API response, typed so tests need no casts at each access. */
export interface Envelope<D = unknown> {
  data: D
  meta: { locale: string; fallback: boolean }
  error: { code: string; details: { path: string }[] }
}

export const json = <D = unknown>(res: { body: unknown }): Envelope<D> => res.body as Envelope<D>
