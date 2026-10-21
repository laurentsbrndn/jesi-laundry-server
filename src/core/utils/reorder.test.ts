import { describe, expect, it } from 'vitest'
import { MAX_REORDER_IDS, applyReorder, findUnknownIds, reorderBody } from './reorder.js'

const id = (n: number) => `0192f3a4-5b6c-7d8e-9f01-${String(n).padStart(12, '0')}`

describe('reorderBody', () => {
  it('accepts 1 to 100 unique UUIDs and keeps their order', () => {
    const ids = [id(3), id(1), id(2)]

    expect(reorderBody.parse({ ids })).toEqual({ ids })
    expect(reorderBody.safeParse({ ids: [id(1)] }).success).toBe(true)
    expect(
      reorderBody.safeParse({ ids: Array.from({ length: MAX_REORDER_IDS }, (_v, i) => id(i)) })
        .success,
    ).toBe(true)
  })

  it.each([
    ['an empty list', { ids: [] }],
    ['more than 100 ids', { ids: Array.from({ length: MAX_REORDER_IDS + 1 }, (_v, i) => id(i)) }],
    ['duplicates', { ids: [id(1), id(1)] }],
    ['a non-UUID', { ids: ['abc'] }],
    ['a missing field', {}],
    ['a non-array', { ids: id(1) }],
  ])('rejects %s', (_case, body) => {
    expect(reorderBody.safeParse(body).success).toBe(false)
  })

  it('ignores other fields', () => {
    expect(Object.keys(reorderBody.parse({ ids: [id(1)], sortOrder: 1 }))).toEqual(['ids'])
  })
})

describe('findUnknownIds', () => {
  it('lists the requested ids that do not exist', () => {
    expect(findUnknownIds([id(1), id(2), id(3)], [id(1), id(3), id(9)])).toEqual([id(2)])
    expect(findUnknownIds([id(1)], [id(1)])).toEqual([])
  })
})

describe('applyReorder', () => {
  it('sets sortOrder 1..n in the given order, one id at a time', async () => {
    const calls: [string, number][] = []

    await applyReorder([id(3), id(1), id(2)], (target, sortOrder) => {
      calls.push([target, sortOrder])
      return Promise.resolve()
    })

    expect(calls).toEqual([
      [id(3), 1],
      [id(1), 2],
      [id(2), 3],
    ])
  })

  it('stops at the first failure', async () => {
    const calls: string[] = []

    await expect(
      applyReorder([id(1), id(2), id(3)], (target) => {
        calls.push(target)
        return target === id(2) ? Promise.reject(new Error('boom')) : Promise.resolve()
      }),
    ).rejects.toThrowError('boom')
    expect(calls).toEqual([id(1), id(2)])
  })
})
