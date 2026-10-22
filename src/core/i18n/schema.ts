import { z } from 'zod'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, isSupportedLocale } from './locales.js'

const unsupported = (value: string) =>
  `Unsupported language "${value}". Supported: ${SUPPORTED_LOCALES.join(', ')}`

/** A language code that is in SUPPORTED_LOCALES. */
export const localeSchema = z.string().superRefine((value, ctx) => {
  if (!isSupportedLocale(value)) ctx.addIssue({ code: 'custom', message: unsupported(value) })
})

/** `?lang=` of the public API; absent means the default language. */
export const langQuery = z.object({
  lang: localeSchema.default(DEFAULT_LOCALE).meta({
    description:
      'Language of the texts: a code from GET /locales. Defaults to the default language. ' +
      'Always send it: the URL, including this parameter, is what the CDN caches.',
  }),
})

export const localeParams = z.object({ locale: localeSchema })

/**
 * The `translations` map of an admin write: language code to that language's fields. Every key must
 * be a supported language. With `requireDefault` (create) the default language must be present.
 */
export function translationsBody<T extends z.ZodType>(
  fields: T,
  options: { requireDefault: boolean },
) {
  return z.record(z.string(), fields).superRefine((map, ctx) => {
    for (const key of Object.keys(map)) {
      if (!isSupportedLocale(key)) {
        ctx.addIssue({ code: 'custom', path: [key], message: unsupported(key) })
      }
    }
    if (options.requireDefault && map[DEFAULT_LOCALE] === undefined) {
      ctx.addIssue({
        code: 'custom',
        message: `The default language "${DEFAULT_LOCALE}" is required`,
      })
    }
  })
}
