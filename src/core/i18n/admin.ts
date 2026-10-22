import { ValidationError } from '../errors/app-error.js'
import { DEFAULT_LOCALE } from './locales.js'

/** The default language is required for every entity, so its translation cannot be deleted. */
export function assertNotDefaultLocale(locale: string): void {
  if (locale === DEFAULT_LOCALE) {
    throw new ValidationError([
      {
        path: 'params.locale',
        message: `The default language "${DEFAULT_LOCALE}" is required and cannot be deleted`,
        code: 'custom',
      },
    ])
  }
}

/** Audit metadata for a write that carries translations: which languages were written. */
export function translationLocales(translations: Record<string, unknown> | undefined): string[] {
  return translations === undefined ? [] : Object.keys(translations)
}

/** The default-language entry of a create body (the schema guarantees it exists). */
export function defaultText<T>(translations: Record<string, T>): T {
  const text = translations[DEFAULT_LOCALE]
  if (text === undefined) throw new Error('The default language translation is missing')
  return text
}
