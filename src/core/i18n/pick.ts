import { DEFAULT_LOCALE } from './locales.js'

/**
 * Picks the translation to show: the requested language, else the default one (a "fallback").
 * One picker per item: `fellBack` tells whether any of the item's translations (the item itself or
 * the entities nested in it) had to fall back, which becomes the item's `fallback` flag.
 * A missing default translation is a data error (admin writes always include it).
 */
export function createTranslationPicker(locale: string) {
  let fellBack = false
  return {
    pick<T extends { locale: string }>(rows: readonly T[]): T {
      const wanted = rows.find((row) => row.locale === locale)
      if (wanted !== undefined) return wanted
      fellBack = true
      const fallback = rows.find((row) => row.locale === DEFAULT_LOCALE)
      if (fallback === undefined) throw new Error('Missing translation in the default language')
      return fallback
    },
    get fellBack(): boolean {
      return fellBack
    },
  }
}

export type TranslationPicker = ReturnType<typeof createTranslationPicker>

/** Prisma `where` for the translations to load: the requested language and the default one. */
export function translationFilter(locale: string): { locale: { in: string[] } } {
  return { locale: { in: [...new Set([locale, DEFAULT_LOCALE])] } }
}

/** Admin side: all translations of a row as `{ id: {...}, en: {...} }`, with `pickFields` choosing the fields. */
export function toTranslationMap<R extends { locale: string }, F>(
  rows: readonly R[],
  pickFields: (row: R) => F,
): Record<string, F> {
  return Object.fromEntries(rows.map((row) => [row.locale, pickFields(row)]))
}

/** Admin side: the default-language row of a row's translations, to label it in lists and references. */
export function defaultTranslation<R extends { locale: string }>(
  rows: readonly R[],
): R | undefined {
  return rows.find((row) => row.locale === DEFAULT_LOCALE)
}
