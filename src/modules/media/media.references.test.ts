import { describe, expect, it, vi } from 'vitest'
import { ValidationError } from '../../core/errors/app-error.js'
import { createAssertMediaExists } from './media.references.js'

const setup = (existing: string[]) => {
  const findExistingIds = vi.fn((ids: readonly string[]) =>
    Promise.resolve(ids.filter((id) => existing.includes(id))),
  )
  return { assertExists: createAssertMediaExists({ findExistingIds }), findExistingIds }
}

describe('assertMediaExists', () => {
  it('passes when every referenced media exists', async () => {
    const { assertExists, findExistingIds } = setup(['a', 'b'])

    await expect(assertExists({ logoId: 'a', ogImageId: 'b' })).resolves.toBeUndefined()
    expect(findExistingIds).toHaveBeenCalledWith(['a', 'b'])
  })

  it('ignores null and undefined fields and does not query when nothing is referenced', async () => {
    const { assertExists, findExistingIds } = setup([])

    await expect(assertExists({ logoId: null, ogImageId: undefined })).resolves.toBeUndefined()
    expect(findExistingIds).not.toHaveBeenCalled()
  })

  it('reports every missing id on its own field', async () => {
    const { assertExists } = setup(['a'])

    const error = await assertExists({ logoId: 'a', ogImageId: 'x', photoId: 'y' }).catch(
      (caught: unknown) => caught,
    )

    expect(error).toBeInstanceOf(ValidationError)
    expect((error as ValidationError).details).toEqual([
      { path: 'body.ogImageId', message: 'No media with this id exists', code: 'custom' },
      { path: 'body.photoId', message: 'No media with this id exists', code: 'custom' },
    ])
  })
})
