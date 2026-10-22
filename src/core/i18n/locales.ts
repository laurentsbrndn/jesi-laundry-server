/**
 * The one place that lists the languages of the API. Adding a language means adding one entry here
 * and filling in its translations through the admin API: no schema change, no migration.
 * Codes are simple lowercase BCP 47 tags such as "id" or "en" (stored as strings, never as an enum).
 */
export interface LocaleDefinition {
  code: string
  /** The language's name in that language, for a language switcher. */
  name: string
}

export const LOCALES: readonly LocaleDefinition[] = [
  { code: 'id', name: 'Bahasa Indonesia' },
  { code: 'en', name: 'English' },
]

/** Every visitor-facing entity must have a translation in this language. */
export const DEFAULT_LOCALE = 'id'

export const SUPPORTED_LOCALES: readonly string[] = LOCALES.map((locale) => locale.code)

export function isSupportedLocale(value: string): boolean {
  return SUPPORTED_LOCALES.includes(value)
}
