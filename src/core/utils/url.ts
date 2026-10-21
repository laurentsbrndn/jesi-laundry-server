import { z } from 'zod'

export interface AllowedHost {
  /** The host and all of its subdomains are accepted ("instagram.com" accepts "www.instagram.com"). */
  host: string
  /** When set, the URL path must start with this prefix. */
  pathPrefix?: string
}

/** Where each kind of link may point. One small table, easy to extend. */
export const URL_ALLOWLISTS = {
  instagram: [{ host: 'instagram.com' }],
  tiktok: [{ host: 'tiktok.com' }],
  facebook: [{ host: 'facebook.com' }, { host: 'fb.com' }, { host: 'fb.me' }],
  googleBusiness: [
    { host: 'google.com' },
    { host: 'g.page' },
    { host: 'goo.gl' },
    { host: 'maps.app.goo.gl' },
  ],
  googleMaps: [
    { host: 'google.com', pathPrefix: '/maps' },
    { host: 'maps.google.com' },
    { host: 'maps.app.goo.gl' },
    { host: 'goo.gl', pathPrefix: '/maps' },
  ],
} as const satisfies Record<string, readonly AllowedHost[]>

function hostMatches(hostname: string, allowed: string): boolean {
  return hostname === allowed || hostname.endsWith(`.${allowed}`)
}

/** True for an https URL without credentials whose host (and path) match one allowlist entry. */
export function isAllowedHttpsUrl(value: string, allowed: readonly AllowedHost[]): boolean {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.protocol !== 'https:' || url.username !== '' || url.password !== '') return false
  const hostname = url.hostname.toLowerCase()
  return allowed.some(
    (entry) =>
      hostMatches(hostname, entry.host) &&
      (entry.pathPrefix === undefined || url.pathname.startsWith(entry.pathPrefix)),
  )
}

/** A URL field: https only, no credentials, host (and path) on the allowlist, at most `maxLength`. */
export function httpsUrl(allowed: readonly AllowedHost[], maxLength = 255) {
  return z
    .string()
    .trim()
    .max(maxLength)
    .refine((value) => isAllowedHttpsUrl(value, allowed), {
      error: `Must be an https link to ${allowed.map((entry) => entry.host).join(', ')}`,
    })
}
