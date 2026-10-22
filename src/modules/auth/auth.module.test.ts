import { describe, expect, it, vi } from 'vitest'
import type * as PasswordModule from '../../core/security/password.js'

const warm = vi.fn()

vi.mock('../../core/security/password.js', async (importOriginal) => ({
  ...(await importOriginal<typeof PasswordModule>()),
  warmDummyPasswordHash: warm,
}))

const { createAuthModule } = await import('./index.js')

describe('createAuthModule', () => {
  it('warms the dummy password hash when the module is built, before any login', () => {
    warm.mockClear()

    createAuthModule()

    expect(warm).toHaveBeenCalledTimes(1)
  })
})
