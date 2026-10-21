import { describe, expect, it } from 'vitest'
import { sha256Hex } from './hash.js'
import { generateSessionToken, hashSessionToken } from './session-token.js'

describe('session tokens', () => {
  it('generates 32 random bytes as 43 base64url characters', () => {
    expect(generateSessionToken()).toMatch(/^[A-Za-z0-9_-]{43}$/)
  })

  it('never repeats', () => {
    const tokens = new Set(Array.from({ length: 200 }, () => generateSessionToken()))

    expect(tokens.size).toBe(200)
  })

  it('stores a 64-hex sha256 of the token, which differs from the token itself', () => {
    const token = generateSessionToken()
    const hash = hashSessionToken(token)

    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).toBe(sha256Hex(token))
    expect(hash).not.toContain(token)
    expect(hashSessionToken(token)).toBe(hash)
  })
})
