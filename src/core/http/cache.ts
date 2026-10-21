import type { RequestHandler } from 'express'

/** Vercel's CDN caches responses with s-maxage; admin edits show up within about a minute. */
export const PUBLIC_CACHE_CONTROL = 'public, max-age=0, s-maxage=60, stale-while-revalidate=600'
export const NO_STORE = 'no-store'

/** Global default: nothing is cacheable unless a public router opts in. */
export const noStore: RequestHandler = (_req, res, next) => {
  res.setHeader('Cache-Control', NO_STORE)
  next()
}

/** Opt-in for public read routes; non-GET methods keep no-store. */
export const publicCache: RequestHandler = (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    res.setHeader('Cache-Control', PUBLIC_CACHE_CONTROL)
  }
  next()
}
