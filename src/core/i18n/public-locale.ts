import type { RequestHandler, Response } from 'express'
import { ValidationError } from '../errors/app-error.js'
import { langQuery } from './schema.js'

/**
 * Reads `?lang=` of a public GET. Only the query string decides the language: Accept-Language is
 * ignored on purpose, so one URL is always one language and the CDN can cache it without `Vary`.
 */
export const publicLocale: RequestHandler = (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    const result = langQuery.safeParse(req.query)
    if (!result.success) {
      throw new ValidationError(
        result.error.issues.map((issue) => ({
          path: ['query', ...issue.path.map(String)].join('.'),
          message: issue.message,
          code: issue.code,
        })),
      )
    }
    res.locals.locale = result.data.lang
  }
  next()
}

export function getLocale(res: Response): string {
  return res.locals.locale as string
}

/** `meta.fallback` is true when the item, or any item in the response, shows the default language instead. */
function anyFallback(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(anyFallback)
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).some(
      ([key, child]) => (key === 'fallback' && child === true) || anyFallback(child),
    )
  }
  return false
}

export function localeMeta(res: Response, data: unknown): { locale: string; fallback: boolean } {
  return { locale: getLocale(res), fallback: anyFallback(data) }
}
