import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDummyPasswordHash, hashPassword, verifyPassword } from './password.js'

describe('passwords', () => {
  it('hashes with argon2id and verifies the right password only', async () => {
    const hash = await hashPassword('correct horse battery')

    expect(hash.startsWith('$argon2id$')).toBe(true)
    await expect(verifyPassword(hash, 'correct horse battery')).resolves.toBe(true)
    await expect(verifyPassword(hash, 'wrong horse battery')).resolves.toBe(false)
    await expect(verifyPassword(hash, '')).resolves.toBe(false)
  })

  it('uses a fresh salt for every hash', async () => {
    const [a, b] = await Promise.all([
      hashPassword('same password 1'),
      hashPassword('same password 1'),
    ])

    expect(a).not.toBe(b)
  })

  it.each(['', 'not-a-hash', '$argon2id$garbage', '$2b$10$abcdefghijklmnopqrstuuK5v8'])(
    'treats the malformed hash %j as a mismatch instead of throwing',
    async (hash) => {
      await expect(verifyPassword(hash, 'anything at all')).resolves.toBe(false)
    },
  )

  it('provides one reusable dummy hash that matches no realistic password', async () => {
    const first = await getDummyPasswordHash()

    expect(first.startsWith('$argon2id$')).toBe(true)
    expect(await getDummyPasswordHash()).toBe(first)
    await expect(verifyPassword(first, 'correct horse battery')).resolves.toBe(false)
  })
})

describe('the dummy hash is ready before the first failed login', () => {
  afterEach(() => {
    vi.doUnmock('@node-rs/argon2')
    vi.resetModules()
  })

  async function freshModule() {
    vi.resetModules()
    const hash = vi.fn((_password: string) => Promise.resolve('$argon2id$dummy'))
    vi.doMock('@node-rs/argon2', () => ({ hash, verify: vi.fn() }))
    const module = await import('./password.js')
    return { module, hash }
  }

  it('is not computed at import, but warming starts the work right away', async () => {
    const { module, hash } = await freshModule()
    expect(hash).not.toHaveBeenCalled()

    module.warmDummyPasswordHash()

    expect(hash).toHaveBeenCalledTimes(1)
  })

  it('is computed once: the first login after warming reuses the same promise', async () => {
    const { module, hash } = await freshModule()

    module.warmDummyPasswordHash()
    module.warmDummyPasswordHash()
    const first = await module.getDummyPasswordHash()
    const second = await module.getDummyPasswordHash()

    expect(hash).toHaveBeenCalledTimes(1)
    expect(first).toBe('$argon2id$dummy')
    expect(second).toBe(first)
  })

  it('forgets a failed warm-up, so the next login retries instead of failing for good', async () => {
    vi.resetModules()
    const hash = vi
      .fn((_password: string) => Promise.resolve('$argon2id$ok'))
      .mockRejectedValueOnce(new Error('out of memory'))
    vi.doMock('@node-rs/argon2', () => ({ hash, verify: vi.fn() }))
    const module = await import('./password.js')

    module.warmDummyPasswordHash()
    await new Promise((resolve) => setTimeout(resolve, 0))

    await expect(module.getDummyPasswordHash()).resolves.toBe('$argon2id$ok')
    expect(hash).toHaveBeenCalledTimes(2)
  })
})
