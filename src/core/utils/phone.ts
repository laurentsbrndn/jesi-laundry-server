import { z } from 'zod'

/** "+62 0812..." is a common typo: a trunk zero after the country code. */
function withoutTrunkZero(national: string): string {
  return national.startsWith('0') ? national.slice(1) : national
}

/**
 * Normalizes an Indonesian phone number to E.164 ("+62..."), or returns null when it is not one.
 * Accepts "0812...", "62812...", "+62 812-...", and the common typo "+62 0812...".
 * Landlines (area codes 2x to 9x) are accepted too; foreign numbers are rejected.
 */
export function normalizeIndonesianPhone(input: string): string | null {
  const compact = input.trim().replace(/[\s().-]/g, '')
  if (!/^\+?\d+$/.test(compact)) return null

  let national: string
  if (compact.startsWith('+62')) national = withoutTrunkZero(compact.slice(3))
  else if (compact.startsWith('+')) return null
  else if (compact.startsWith('62')) national = withoutTrunkZero(compact.slice(2))
  else if (compact.startsWith('0')) national = compact.slice(1)
  else return null

  return /^[1-9]\d{7,12}$/.test(national) ? `+62${national}` : null
}

export const phoneSchema = z
  .string()
  .trim()
  .max(30)
  .transform((value, ctx) => {
    const normalized = normalizeIndonesianPhone(value)
    if (normalized === null) {
      ctx.addIssue({ code: 'custom', message: 'Must be a valid Indonesian phone number' })
      return z.NEVER
    }
    return normalized
  })

/** Fewer digits than this would match almost every number, so such a search is not treated as a phone. */
const MIN_PHONE_SEARCH_DIGITS = 3

/**
 * Turns what an admin typed in a search box into a piece of an E.164 number that can be matched with
 * `contains`, or null when the text does not look like a phone number. A complete number is
 * normalized ("0812-3456-7890" and "+62 812 3456 7890" both give "+6281234567890"); a partial one
 * keeps its national digits ("0812" gives "812", "+62812" gives "812").
 */
export function phoneSearchFragment(input: string): string | null {
  const compact = input.trim().replace(/[\s().-]/g, '')
  if (!/^\+?\d+$/.test(compact)) return null

  const normalized = normalizeIndonesianPhone(compact)
  if (normalized !== null) return normalized

  let national = compact
  if (national.startsWith('+62')) national = national.slice(3)
  else if (national.startsWith('62')) national = national.slice(2)
  else if (national.startsWith('+')) return null
  national = national.replace(/^0+/, '')
  return national.length >= MIN_PHONE_SEARCH_DIGITS ? national : null
}
