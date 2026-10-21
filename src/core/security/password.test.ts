import { describe, expect, it } from 'vitest'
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
