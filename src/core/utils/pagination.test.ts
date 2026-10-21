import { describe, expect, it } from 'vitest'
import { paginationQuery, toSkipTake } from './pagination.js'

describe('paginationQuery', () => {
  it('defaults to page 1 and 20 items', () => {
    expect(paginationQuery.parse({})).toEqual({ page: 1, pageSize: 20 })
  })

  it('coerces query strings', () => {
    expect(paginationQuery.parse({ page: '3', pageSize: '50' })).toEqual({ page: 3, pageSize: 50 })
  })

  it.each([
    { page: '0' },
    { page: '-1' },
    { page: '1.5' },
    { page: 'abc' },
    { pageSize: '0' },
    { pageSize: '101' },
  ])('rejects %j', (query) => {
    expect(paginationQuery.safeParse(query).success).toBe(false)
  })

  it('accepts the maximum page size of 100', () => {
    expect(paginationQuery.parse({ pageSize: '100' }).pageSize).toBe(100)
  })

  it('computes skip and take', () => {
    expect(toSkipTake({ page: 1, pageSize: 20 })).toEqual({ skip: 0, take: 20 })
    expect(toSkipTake({ page: 3, pageSize: 10 })).toEqual({ skip: 20, take: 10 })
  })
})
