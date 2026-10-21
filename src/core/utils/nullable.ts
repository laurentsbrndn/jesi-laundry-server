import { z } from 'zod'

/** "" and whitespace-only strings become null, so a form can clear an optional field either way. */
const emptyToNull = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? null : value

/** An optional text-like field that may be cleared: null or empty clears it. */
export const nullableField = <T extends z.ZodType>(schema: T) =>
  z.preprocess(emptyToNull, schema.nullable())

/** A valid IANA time zone name such as "Asia/Jakarta" (offsets like "+07:00" are not accepted). */
export function isValidTimeZone(value: string): boolean {
  if (!/^(UTC|[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+)$/.test(value)) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}
