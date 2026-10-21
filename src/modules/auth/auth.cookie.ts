import type { Response } from 'express'
import { env } from '../../config/env.js'

export const ADMIN_COOKIE_PATH = '/api/v1/admin'

export interface SessionCookieSettings {
  name: string
  sameSite: 'lax' | 'none'
  /** Always true in production and whenever SameSite=None (browsers require it). */
  secure: boolean
  domain?: string | undefined
}

export function cookieSettingsFromEnv(): SessionCookieSettings {
  return {
    name: env.SESSION_COOKIE_NAME,
    sameSite: env.COOKIE_SAMESITE,
    secure: env.NODE_ENV === 'production' || env.COOKIE_SAMESITE === 'none',
    domain: env.COOKIE_DOMAIN,
  }
}

function baseOptions(settings: SessionCookieSettings) {
  return {
    httpOnly: true,
    secure: settings.secure,
    sameSite: settings.sameSite,
    path: ADMIN_COOKIE_PATH,
    ...(settings.domain !== undefined && { domain: settings.domain }),
  } as const
}

/** Sets the session cookie; its lifetime follows the server-side expiry. */
export function setSessionCookie(
  res: Response,
  settings: SessionCookieSettings,
  token: string,
  expiresAt: Date,
  now: Date,
): void {
  res.cookie(settings.name, token, {
    ...baseOptions(settings),
    maxAge: Math.max(0, expiresAt.getTime() - now.getTime()),
  })
}

export function clearSessionCookie(res: Response, settings: SessionCookieSettings): void {
  res.clearCookie(settings.name, baseOptions(settings))
}
