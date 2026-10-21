import type { AuthContext } from '../core/auth/auth-context.js'

declare global {
  namespace Express {
    interface Locals {
      /** Set by the request-id middleware for every request. */
      requestId: string
      /** Set by the validate middleware: parsed params, query, and body. */
      validated?: Partial<Record<'params' | 'query' | 'body', unknown>>
      /** Set by requireAuth on admin routes. */
      auth?: AuthContext
    }
  }
}

export {}
