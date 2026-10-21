import type { Request, RequestHandler, Response } from 'express'
import type { z } from 'zod'
import { ValidationError } from '../errors/app-error.js'

type RequestPart = 'params' | 'query' | 'body'

export type RequestSchemas = Partial<Record<RequestPart, z.ZodType>>

type ValidatedInput<S extends RequestSchemas> = {
  [K in keyof S]: S[K] extends z.ZodType ? z.output<S[K]> : never
}

interface ValidationIssue {
  path: string
  message: string
  code: string
}

const PARTS: readonly RequestPart[] = ['params', 'query', 'body']

function readPart(req: Request, part: RequestPart): unknown {
  if (part === 'params') return req.params
  if (part === 'query') return req.query
  return req.body
}

/**
 * Builds a middleware that validates the given request parts with Zod (unknown keys are stripped
 * by z.object) and a typed getter for controllers. Express 5 exposes req.query as a read-only
 * getter, so parsed values live in res.locals.validated instead of replacing the request fields.
 */
export function validate<S extends RequestSchemas>(
  schemas: S,
): RequestHandler & { get: (res: Response) => ValidatedInput<S> } {
  const middleware: RequestHandler = (req, res, next) => {
    const issues: ValidationIssue[] = []
    const validated: Partial<Record<RequestPart, unknown>> = {}

    for (const part of PARTS) {
      const schema = schemas[part]
      if (schema === undefined) continue
      const result = schema.safeParse(readPart(req, part))
      if (result.success) {
        validated[part] = result.data
      } else {
        for (const issue of result.error.issues) {
          issues.push({
            path: [part, ...issue.path.map(String)].join('.'),
            message: issue.message,
            code: issue.code,
          })
        }
      }
    }

    if (issues.length > 0) throw new ValidationError(issues)
    res.locals.validated = validated
    next()
  }

  return Object.assign(middleware, {
    get: (res: Response) => res.locals.validated as ValidatedInput<S>,
  })
}
