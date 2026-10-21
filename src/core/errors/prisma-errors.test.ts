import { describe, expect, it } from 'vitest'
import { mapPrismaError } from './prisma-errors.js'

function prismaError(code: string): Error {
  const error = new Error(`Prisma ${code}`)
  error.name = 'PrismaClientKnownRequestError'
  return Object.assign(error, { code })
}

describe('mapPrismaError', () => {
  it.each([
    ['P2002', 'CONFLICT', 409],
    ['P2003', 'CONFLICT', 409],
    ['P2025', 'NOT_FOUND', 404],
  ])('maps %s to %s', (code, appCode, status) => {
    const mapped = mapPrismaError(prismaError(code))

    expect(mapped).toMatchObject({ code: appCode, status })
  })

  it('keeps the original error as the cause', () => {
    const original = prismaError('P2002')

    expect(mapPrismaError(original)?.cause).toBe(original)
  })

  it('ignores other Prisma codes, other errors, and non-errors', () => {
    expect(mapPrismaError(prismaError('P1001'))).toBeUndefined()
    expect(mapPrismaError(new Error('plain'))).toBeUndefined()
    expect(mapPrismaError(Object.assign(new Error('x'), { code: 'P2002' }))).toBeUndefined()
    expect(mapPrismaError('P2002')).toBeUndefined()
  })
})
