import { z } from 'zod'

/** Minutes since 00:00 (business timezone) to "HH:mm". */
export function minutesToHHmm(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

/** "07:00" -> 420. Only 00:00 to 23:59 are valid. */
export function hhmmToMinutes(value: string): number {
  const [hours = '0', minutes = '0'] = value.split(':')
  return Number(hours) * 60 + Number(minutes)
}

/** A 24-hour "HH:mm" time of day. */
export const hhmmSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Must be a time as HH:mm')

/** An ISO 8601 date-time with `Z` or an offset ("2026-11-01T00:00:00+07:00"), parsed to a Date (UTC). */
export const isoDateTimeSchema = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value))
