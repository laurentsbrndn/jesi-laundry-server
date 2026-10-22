import { Router } from 'express'
import { ok } from '../http/response.js'
import { DEFAULT_LOCALE, LOCALES } from './locales.js'

/** GET /locales: the languages the API serves and the default one. Not language dependent. */
export const localesPublicRouter = Router().get('/locales', (_req, res) => {
  ok(res, { default: DEFAULT_LOCALE, supported: LOCALES })
})
