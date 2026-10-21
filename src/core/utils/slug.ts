import { z } from 'zod'

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const slugSchema = z.string().max(170).regex(SLUG_PATTERN, 'Must be a lowercase slug')

/** Route params for endpoints addressed by slug, e.g. GET /services/:slug. */
export const slugParams = z.object({ slug: slugSchema })

export const MAX_SLUG_LENGTH = 120

/** "Cuci Sepatu & Tas!" -> "cuci-sepatu-tas": lowercase, no diacritics, hyphen separated. */
export function slugify(name: string, maxLength = MAX_SLUG_LENGTH): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '')
}

const MAX_SLUG_ATTEMPTS = 100

/**
 * Returns `base`, or `base-2`, `base-3`, ... until `exists` says the slug is free. The base is cut so
 * the suffix never pushes the slug over `maxLength`.
 */
export async function uniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>,
  maxLength = MAX_SLUG_LENGTH,
): Promise<string> {
  if (!(await exists(base))) return base
  for (let attempt = 2; attempt <= MAX_SLUG_ATTEMPTS; attempt += 1) {
    const suffix = `-${attempt}`
    const candidate = `${base.slice(0, maxLength - suffix.length).replace(/-+$/g, '')}${suffix}`
    if (!(await exists(candidate))) return candidate
  }
  throw new Error(`Could not find a free slug for "${base}"`)
}
