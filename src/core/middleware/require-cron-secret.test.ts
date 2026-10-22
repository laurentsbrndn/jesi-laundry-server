import type { Request, Response } from 'express'
import { describe, expect, it, vi } from 'vitest'
import { UnauthenticatedError } from '../errors/app-error.js'
import { requireCronSecret } from './require-cron-secret.js'

const SECRET = 's'.repeat(40)

function run(secret: string | undefined, authorization: string | undefined) {
  const get = vi.fn((name: string) => (name === 'authorization' ? authorization : undefined))
  const next = vi.fn((_error?: unknown) => undefined)
  requireCronSecret(secret)({ get } as unknown as Request, {} as Response, next)
  const firstCall = next.mock.calls[0]
  return { called: next.mock.calls.length, error: firstCall?.[0] }
}

describe('requireCronSecret', () => {
  it.each([
    ['the exact bearer token', `Bearer ${SECRET}`],
    ['a lowercase scheme', `bearer ${SECRET}`],
  ])('lets through %s', (_case, header) => {
    expect(run(SECRET, header)).toEqual({ called: 1, error: undefined })
  })

  it.each([
    ['a missing header', undefined],
    ['an empty header', ''],
    ['a wrong token', `Bearer ${'x'.repeat(40)}`],
    ['a token that is a prefix of the secret', `Bearer ${SECRET.slice(0, 20)}`],
    ['a token that extends the secret', `Bearer ${SECRET}extra`],
    ['another scheme', `Basic ${SECRET}`],
    ['the secret without a scheme', SECRET],
    ['two spaces', `Bearer  ${SECRET}`],
    ['no token', 'Bearer '],
  ])('answers 401 for %s', (_case, header) => {
    const { called, error } = run(SECRET, header)

    expect(called).toBe(1)
    expect(error).toBeInstanceOf(UnauthenticatedError)
  })

  it('closes the route for everyone when no secret is configured', () => {
    for (const header of [undefined, 'Bearer ', 'Bearer undefined', `Bearer ${SECRET}`]) {
      expect(run(undefined, header).error).toBeInstanceOf(UnauthenticatedError)
    }
  })
})
